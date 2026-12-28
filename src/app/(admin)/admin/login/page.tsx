'use client';

import { startAuthentication, type PublicKeyCredentialRequestOptionsJSON } from '@simplewebauthn/browser';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { apiFetch, ApiError } from '@/lib/api';
import { useAdminAuth } from '@/contexts/AdminAuthContext';
import { Logo } from '@/components/Logo';

export default function AdminLoginPage() {
  const router = useRouter();
  const { refresh } = useAdminAuth();
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handlePasskeyLogin = async () => {
    setError(null);
    setSubmitting(true);
    try {
      const optionsJSON = await apiFetch<PublicKeyCredentialRequestOptionsJSON>(
        '/api/admin/auth/passkey/login/options',
        { method: 'POST' }
      );
      const response = await startAuthentication({ optionsJSON });
      await apiFetch('/api/admin/auth/passkey/login/verify', {
        method: 'POST',
        body: JSON.stringify({ response }),
      });
      await refresh();
      router.push('/');
    } catch (err) {
      // APIの外で失敗するのは、指紋認証のキャンセルや、この端末にパスキーが無いとき
      setError(err instanceof ApiError ? err.message : 'Couldn\'t log in with your passkey. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-8">
      <div className="w-full max-w-sm bg-white rounded-2xl shadow-md p-8">
        <h1 className="flex items-center justify-center gap-2 text-xl font-bold text-gray-900 mb-6">
          <Logo size={24} />
          Admin login
        </h1>

        <button
          type="button"
          onClick={handlePasskeyLogin}
          disabled={submitting}
          className="w-full py-3 bg-gray-900 text-white font-semibold rounded-xl shadow hover:bg-gray-800 transition disabled:opacity-50"
        >
          {submitting ? 'Logging in...' : 'Log in with passkey'}
        </button>

        {error && <p className="mt-4 text-center text-sm text-red-600">{error}</p>}
      </div>
    </main>
  );
}
