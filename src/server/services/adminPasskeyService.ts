import { createHash } from 'node:crypto';
import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
  type AuthenticationResponseJSON,
  type RegistrationResponseJSON,
  type WebAuthnCredential,
} from '@simplewebauthn/server';
import { adminRelyingParty } from '@/server/adminOrigin';
import { HttpError } from '@/server/http';
import { prisma } from '@/server/lib/prisma';

const CHALLENGE_TTL_MS = 5 * 60 * 1000;
const EXPIRED_LINK_MESSAGE = 'This registration link is invalid or has expired. Create a new one.';
const LOGIN_FAILED_MESSAGE = "Couldn't log in with your passkey.";

type Transports = NonNullable<WebAuthnCredential['transports']>;

export function hashRegistrationToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

async function saveChallenge(challenge: string): Promise<void> {
  // 使われなかったものが溜まらないように、ついでに期限切れを消す
  await prisma.adminPasskeyChallenge.deleteMany({ where: { expiresAt: { lte: new Date() } } });
  await prisma.adminPasskeyChallenge.create({
    data: { challenge, expiresAt: new Date(Date.now() + CHALLENGE_TTL_MS) },
  });
}

/** 期限内のチャレンジなら true。一度確かめたものは消えるので、二度は通らない */
async function consumeChallenge(challenge: string): Promise<boolean> {
  const { count } = await prisma.adminPasskeyChallenge.deleteMany({
    where: { challenge, expiresAt: { gt: new Date() } },
  });
  return count === 1;
}

async function findRegistration(token: string) {
  const registration = await prisma.adminPasskeyRegistration.findFirst({
    where: { tokenHash: hashRegistrationToken(token), expiresAt: { gt: new Date() } },
    include: { admin: { include: { passkeys: true } } },
  });
  if (!registration) {
    throw new HttpError(EXPIRED_LINK_MESSAGE, 400);
  }
  return registration;
}

export class AdminPasskeyService {
  async registrationOptions(token: string) {
    const { admin } = await findRegistration(token);
    const { rpID, rpName } = adminRelyingParty();
    const options = await generateRegistrationOptions({
      rpID,
      rpName,
      userName: admin.email,
      userID: new TextEncoder().encode(admin.id),
      // 同じ端末に二重に登録しない
      excludeCredentials: admin.passkeys.map((p) => ({
        id: p.credentialId,
        transports: p.transports as Transports,
      })),
      // メールアドレスを入れずにログインできるパスキーにし、指紋やPINでの本人確認を必須にする
      authenticatorSelection: { residentKey: 'required', userVerification: 'required' },
    });
    await saveChallenge(options.challenge);
    return options;
  }

  /** 登録して、そのままログインさせる管理者を返す */
  async register(token: string, response: RegistrationResponseJSON) {
    const registration = await findRegistration(token);
    const { origin, rpID } = adminRelyingParty();
    const result = await verifyRegistrationResponse({
      response,
      expectedChallenge: consumeChallenge,
      expectedOrigin: origin,
      expectedRPID: rpID,
      requireUserVerification: true,
    }).catch((error: unknown) => {
      console.error('passkey registration rejected:', error);
      return null;
    });
    if (!result?.verified) {
      throw new HttpError("Couldn't register the passkey. Please try again.", 400);
    }
    const { credential } = result.registrationInfo;

    await prisma.$transaction(async (tx) => {
      // リンクは一回限り。同時に使われても、消せた側だけが登録できる
      const { count } = await tx.adminPasskeyRegistration.deleteMany({ where: { id: registration.id } });
      if (count !== 1) {
        throw new HttpError(EXPIRED_LINK_MESSAGE, 400);
      }
      await tx.adminPasskey.create({
        data: {
          adminId: registration.adminId,
          credentialId: credential.id,
          publicKey: credential.publicKey,
          counter: BigInt(credential.counter),
          transports: credential.transports ?? [],
        },
      });
    });
    return { id: registration.admin.id, email: registration.admin.email };
  }

  async loginOptions() {
    // 端末に保存されたパスキーから選ぶので、候補（allowCredentials）は渡さない
    const options = await generateAuthenticationOptions({
      rpID: adminRelyingParty().rpID,
      userVerification: 'required',
    });
    await saveChallenge(options.challenge);
    return options;
  }

  async login(response: AuthenticationResponseJSON) {
    const passkey = await prisma.adminPasskey.findUnique({
      where: { credentialId: response.id },
      include: { admin: { select: { id: true, email: true } } },
    });
    if (!passkey) {
      throw new HttpError(LOGIN_FAILED_MESSAGE, 401);
    }
    const { origin, rpID } = adminRelyingParty();
    const result = await verifyAuthenticationResponse({
      response,
      expectedChallenge: consumeChallenge,
      expectedOrigin: origin,
      expectedRPID: rpID,
      credential: {
        id: passkey.credentialId,
        publicKey: new Uint8Array(passkey.publicKey),
        counter: Number(passkey.counter),
        transports: passkey.transports as Transports,
      },
      requireUserVerification: true,
    }).catch((error: unknown) => {
      console.error('passkey login rejected:', error);
      return null;
    });
    if (!result?.verified) {
      throw new HttpError(LOGIN_FAILED_MESSAGE, 401);
    }
    await prisma.adminPasskey.update({
      where: { id: passkey.id },
      data: { counter: BigInt(result.authenticationInfo.newCounter), lastUsedAt: new Date() },
    });
    return passkey.admin;
  }
}
