'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import api from '@/lib/api';
import { useAuthStore } from '@/store/auth.store';
import { connectSocket } from '@/lib/socket';

type Step = 1 | 2;

export default function RegisterPage() {
  const t = useTranslations('auth');
  const tc = useTranslations('common');
  const router = useRouter();
  const { setAuth } = useAuthStore();

  const [step, setStep] = useState<Step>(1);
  const [form, setForm] = useState({
    fullName: '', nickname: '', gender: '', interestedIn: '',
    birthDate: '', email: '', password: '', agreeTerms: false,
  });
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const set = (field: string, value: string | boolean) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.agreeTerms) { setError('Please accept the Terms & Privacy Policy'); return; }
    setError(''); setLoading(true);
    try {
      const { data } = await api.post('/auth/register', {
        fullName: form.fullName, nickname: form.nickname,
        gender: form.gender, interestedIn: form.interestedIn,
        birthDate: form.birthDate, email: form.email, password: form.password,
      });
      setAuth(data.data.user, data.data.accessToken, data.data.refreshToken);
      connectSocket();
      router.replace('/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.error?.message || tc('error'));
      setStep(2);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold">{t('register')}</h2>
        <span className="text-xs text-muted-foreground">Step {step}/2</span>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">{error}</div>
      )}

      <form onSubmit={step === 1 ? (e) => { e.preventDefault(); setStep(2); } : handleSubmit}
        className="space-y-4">

        {step === 1 && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium">{t('fullName')}</label>
                <input value={form.fullName} onChange={(e) => set('fullName', e.target.value)}
                  required className="mt-1 w-full px-3 py-2 rounded-lg border bg-background focus:outline-none focus:ring-2 focus:ring-primary" />
              </div>
              <div>
                <label className="text-sm font-medium">{t('nickname')}</label>
                <input value={form.nickname} onChange={(e) => set('nickname', e.target.value)}
                  required className="mt-1 w-full px-3 py-2 rounded-lg border bg-background focus:outline-none focus:ring-2 focus:ring-primary" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium">{t('gender')}</label>
                <select value={form.gender} onChange={(e) => set('gender', e.target.value)}
                  required className="mt-1 w-full px-3 py-2 rounded-lg border bg-background focus:outline-none focus:ring-2 focus:ring-primary">
                  <option value="">Select...</option>
                  {(['male','female','non_binary','other'] as const).map(g => (
                    <option key={g} value={g}>{t(`genderOptions.${g}`)}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium">{t('interestedIn')}</label>
                <select value={form.interestedIn} onChange={(e) => set('interestedIn', e.target.value)}
                  required className="mt-1 w-full px-3 py-2 rounded-lg border bg-background focus:outline-none focus:ring-2 focus:ring-primary">
                  <option value="">Select...</option>
                  {(['male','female','everyone'] as const).map(i => (
                    <option key={i} value={i}>{t(`interestedInOptions.${i}`)}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="text-sm font-medium">{t('birthDate')}</label>
              <input type="date" value={form.birthDate} onChange={(e) => set('birthDate', e.target.value)}
                required max={new Date(Date.now() - 18*365.25*24*3600*1000).toISOString().split('T')[0]}
                className="mt-1 w-full px-3 py-2 rounded-lg border bg-background focus:outline-none focus:ring-2 focus:ring-primary" />
            </div>

            <button type="submit"
              className="w-full py-2.5 rounded-lg bg-primary text-primary-foreground font-medium hover:opacity-90 transition">
              {tc('next')} →
            </button>
          </>
        )}

        {step === 2 && (
          <>
            <div>
              <label className="text-sm font-medium">{t('email')}</label>
              <input type="email" value={form.email} onChange={(e) => set('email', e.target.value)}
                required className="mt-1 w-full px-3 py-2 rounded-lg border bg-background focus:outline-none focus:ring-2 focus:ring-primary" />
            </div>

            <div>
              <label className="text-sm font-medium">{t('password')}</label>
              <div className="relative mt-1">
                <input type={showPass ? 'text' : 'password'} value={form.password}
                  onChange={(e) => set('password', e.target.value)} required minLength={8}
                  className="w-full px-3 py-2 pr-10 rounded-lg border bg-background focus:outline-none focus:ring-2 focus:ring-primary" />
                <button type="button" onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <label className="flex items-start gap-2 text-sm cursor-pointer">
              <input type="checkbox" checked={form.agreeTerms}
                onChange={(e) => set('agreeTerms', e.target.checked)} className="mt-0.5 rounded" />
              <span className="text-muted-foreground">{t('terms')}</span>
            </label>

            <div className="grid grid-cols-2 gap-3">
              <button type="button" onClick={() => setStep(1)}
                className="py-2.5 rounded-lg border font-medium hover:bg-muted transition">
                ← {tc('back')}
              </button>
              <button type="submit" disabled={loading}
                className="py-2.5 rounded-lg bg-primary text-primary-foreground font-medium hover:opacity-90 transition disabled:opacity-50 flex items-center justify-center gap-2">
                {loading && <Loader2 size={16} className="animate-spin" />}
                {t('register')}
              </button>
            </div>
          </>
        )}
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        {t('hasAccount')}{' '}
        <Link href="/login" className="text-primary font-medium hover:underline">{t('signIn')}</Link>
      </p>
    </>
  );
}
