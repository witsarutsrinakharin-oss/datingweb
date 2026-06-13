'use client';

import { useTranslations } from 'next-intl';
import { Bell } from 'lucide-react';
import { useNotificationsStore } from '@/store/notifications.store';
import { formatDistanceToNow } from 'date-fns';
import api from '@/lib/api';

const TYPE_LABELS: Record<string, string> = {
  message: 'newMessage', photo_request: 'photoRequest', photo_approved: 'photoApproved',
  like: 'like', mention: 'mention',
};

export default function NotificationsPage() {
  const t = useTranslations('notifications');
  const { notifications, markRead, markAllRead } = useNotificationsStore();

  async function handleMarkRead(id: string) {
    await api.patch(`/notifications/${id}/read`);
    markRead(id);
  }

  async function handleMarkAllRead() {
    await api.patch('/notifications/read-all');
    markAllRead();
  }

  return (
    <div className="max-w-xl mx-auto space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t('title')}</h1>
        {notifications.some(n => !n.isRead) && (
          <button onClick={handleMarkAllRead} className="text-sm text-primary hover:underline">
            {t('markAllRead')}
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <Bell size={32} className="mx-auto mb-3 opacity-30" />
          {t('empty')}
        </div>
      ) : (
        <div className="space-y-2">
          {notifications.map(n => (
            <button key={n.id} onClick={() => !n.isRead && handleMarkRead(n.id)}
              className={`w-full flex items-start gap-3 p-4 rounded-xl border text-left transition hover:bg-muted ${
                !n.isRead ? 'bg-primary/5 border-primary/20' : 'bg-card'
              }`}>
              <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${!n.isRead ? 'bg-primary' : 'bg-transparent'}`} />
              <div className="flex-1 min-w-0">
                <p className="text-sm">
                  <span className="font-medium">Someone</span>{' '}
                  {t((TYPE_LABELS[n.type] ?? 'newMessage') as any)}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
