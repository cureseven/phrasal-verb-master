'use client';

import { startRegistration, type PublicKeyCredentialCreationOptionsJSON } from '@simplewebauthn/browser';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Logo } from '@/components/Logo';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { apiFetch, ApiError } from '@/lib/api';

/** 登録リンク（…/passkey/setup#token=…）の開き先。ログインしていなくても使う */
export default function AdminPasskeySetupPage() {
  const router = useRouter();
  const { refresh } = useAdminAuth();
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleRegister = async () => {
    setError(null);
    const token = new URLSearchParams(window.location.hash.slice(1)).get('token');
    if (!token) {
      setError('Open the registration link again.');
      return;
    }
    setSubmitting(true);
    try {
      const optionsJSON = await apiFetch<PublicKeyCredentialCreationOptionsJSON>(
        '/api/admin/auth/passkey/register/options',
        { method: 'POST', body: JSON.stringify({ token }) }
      );
      const response = await startRegistration({ optionsJSON });
      await apiFetch('/api/admin/auth/passkey/register/verify', {
        method: 'POST',
        body: JSON.stringify({ token, response }),
      });
      await refresh();
      // 使い終わったトークンを、履歴に残さず画面を移る
      router.replace('/');
    } catch (err) {
      // InvalidStateError は、登録済みのパスキーがこの端末にある（同期されてきたものを含む）ということ
      const alreadyRegistered = err instanceof Error && err.name === 'InvalidStateError';
      setError(
        err instanceof ApiError
          ? err.message
          : alreadyRegistered
            ? 'This device already has a passkey. Use "Log in with passkey" on the login page.'
            : 'Couldn\'t create a passkey. Please try again.'
      );
      setSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-8">
      <div className="w-full max-w-sm bg-white rounded-2xl shadow-md p-8 text-center">
        <h1 className="flex items-center justify-center gap-2 text-xl font-bold text-gray-900 mb-4">
          <Logo size={24} />
          Register a passkey
        </h1>
        <p className="mb-6 text-sm text-gray-500">
          Log in to the admin area with the fingerprint or PIN on this device.
        </p>
        {error && <p className="mb-4 text-sm text-red-600">{error}</p>}
        <button
          type="button"
          onClick={handleRegister}
          disabled={submitting}
          className="w-full py-3 bg-gray-900 text-white font-semibold rounded-xl shadow hover:bg-gray-800 transition disabled:opacity-50"
        >
          {submitting ? 'Registering...' : 'Create a passkey on this device'}
        </button>
      </div>
    </main>
  );
}
