'use client';

import { useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuthStore } from '@/store/auth.store';
import { connectSocket } from '@/lib/socket';
import api from '@/lib/api';

export default function OAuthCallbackPage() {
  const router = useRouter();
  const params = useSearchParams();
  const { setAuth } = useAuthStore();

  useEffect(() => {
    const token = params.get('token');
    const refresh = params.get('refresh');
    if (!token || !refresh) { router.replace('/login'); return; }

    localStorage.setItem('access_token', token);
    localStorage.setItem('refresh_token', refresh);

    api.get('/users/me').then(({ data }) => {
      setAuth(data.data, token, refresh);
      connectSocket();
      router.replace('/dashboard');
    }).catch(() => router.replace('/login'));
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-muted-foreground text-sm">Signing you in...</p>
      </div>
    </div>
  );
}
