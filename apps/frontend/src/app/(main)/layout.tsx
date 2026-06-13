'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/auth.store';
import { connectSocket, getSocket } from '@/lib/socket';
import { useNotificationsStore } from '@/store/notifications.store';
import Navbar from '@/components/layout/Navbar';
import api from '@/lib/api';

export default function MainLayout({ children }: { children: React.ReactNode }) {
  const { user, accessToken } = useAuthStore();
  const router = useRouter();
  const { setNotifications, addNotification } = useNotificationsStore();

  useEffect(() => {
    if (!accessToken || !user) { router.replace('/login'); return; }

    const socket = connectSocket();

    socket.on('notification', (n: any) => addNotification(n));

    api.get('/notifications').then(({ data }) => setNotifications(data.data));

    return () => { socket.off('notification'); };
  }, [accessToken, user]);

  if (!user) return null;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 py-6">{children}</main>
    </div>
  );
}
