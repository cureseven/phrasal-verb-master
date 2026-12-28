'use client';

import { useEffect, useState } from 'react';
import { HangOn } from '@/components/HangOn';
import { PhrasalCard } from '@/components/PhrasalCard';
import { SignupGate } from '@/components/SignupGate';
import { useAuth } from '@/contexts/AuthContext';
import type { Locale } from '@/i18n/config';
import { useI18n } from '@/i18n/I18nContext';
import { apiFetch } from '@/lib/api';
import type { HubKind, PublicPhrasalVerb } from '@/server/services/verbsService';

interface Props {
  lang: Locale;
  kind: HubKind;
  name: string;
  /** ページのHTMLに入っている、最初の1行ぶん */
  preview: PublicPhrasalVerb[];
  total: number;
}

/** 動詞・副詞/前置詞のページの句動詞の並び。ログイン中だけ残りを取りに行く */
export function HubPhrasals({ lang, kind, name, preview, total }: Props) {
  const { user } = useAuth();
  const { t, errorMessage } = useI18n();
  const [all, setAll] = useState<PublicPhrasalVerb[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      return;
    }
    let cancelled = false;
    apiFetch<PublicPhrasalVerb[]>(`/api/${kind === 'verbs' ? 'verb-hubs' : 'particle-hubs'}/${encodeURIComponent(name)}?lang=${lang}`)
      .then((data) => {
        if (!cancelled) setAll(data);
      })
      .catch((err: unknown) => {
        console.error('句動詞の取得に失敗しました:', err);
        if (!cancelled) setError(errorMessage(err, t.list.fetchFailed));
      });
    return () => {
      cancelled = true;
    };
  }, [user, kind, name, lang, t, errorMessage]);

  const shown = user && all ? all : preview;

  return (
    <>
      <SignupGate
        variant="card"
        total={total}
        className="grid gap-3 sm:grid-cols-2"
        items={shown.map((verb) => (
          <PhrasalCard key={verb.id} lang={lang} verb={verb} />
        ))}
      />
      {user && !all && (error ? <p className="mt-3 text-red-600">{error}</p> : <p className="mt-3 text-gray-500"><HangOn /></p>)}
    </>
  );
}
