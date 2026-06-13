'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { useParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { MessageCircle, Heart, Lock, CheckCircle, Loader2, Flag, Ban } from 'lucide-react';
import api from '@/lib/api';
import { useAuthStore } from '@/store/auth.store';
import { getAge } from '@/lib/utils';

export default function ProfilePage() {
  const { id } = useParams<{ id: string }>();
  const t = useTranslations('profile');
  const ts = useTranslations('safety');
  const { user: me } = useAuthStore();

  const [user, setUser] = useState<any>(null);
  const [photos, setPhotos] = useState<any[]>([]);
  const [photoReqStatus, setPhotoReqStatus] = useState<'none' | 'pending' | 'approved'>('none');
  const [loading, setLoading] = useState(true);
  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] = useState('');

  const isOwn = me?.id === id;

  useEffect(() => {
    Promise.all([
      api.get(`/users/${id}`),
      api.get(`/users/${id}/photos`).catch(() => ({ data: { data: [] } })),
    ]).then(([uRes, pRes]) => {
      setUser(uRes.data.data);
      setPhotos(pRes.data.data || []);
      setLoading(false);
    });
  }, [id]);

  async function requestPhotos() {
    await api.post(`/photos/requests/${id}`);
    setPhotoReqStatus('pending');
  }

  async function handleBlock() {
    if (confirm(ts('blockConfirm'))) await api.post(`/blocks/${id}`);
  }

  async function handleReport() {
    await api.post('/reports', { reportedId: id, reason: reportReason });
    setShowReport(false);
  }

  if (loading) return <div className="flex justify-center py-16"><Loader2 className="animate-spin text-primary" /></div>;
  if (!user) return <div className="text-center py-16 text-muted-foreground">User not found</div>;

  const publicPhotos = photos.filter(p => !p.isPrivate);
  const privatePhotos = photos.filter(p => p.isPrivate);

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      {/* Cover + avatar */}
      <div className="relative bg-muted rounded-2xl overflow-hidden">
        <div className="h-40 bg-gradient-to-br from-rose-200 to-pink-300">
          {user.coverUrl && <Image src={user.coverUrl} alt="" fill className="object-cover" />}
        </div>
        <div className="px-5 pb-5">
          <div className="flex items-end justify-between -mt-10 mb-3">
            <div className="relative">
              <div className="w-20 h-20 rounded-2xl border-4 border-card overflow-hidden bg-muted">
                {user.avatarUrl
                  ? <Image src={user.avatarUrl} alt="" fill className="object-cover" />
                  : <div className="absolute inset-0 flex items-center justify-center text-3xl font-bold text-muted-foreground">
                      {user.nickname?.[0]?.toUpperCase()}
                    </div>
                }
              </div>
              {user.isOnline && (
                <span className="absolute bottom-1 right-1 w-3.5 h-3.5 bg-green-400 rounded-full border-2 border-card" />
              )}
            </div>
            {!isOwn && (
              <div className="flex gap-2 pb-1">
                <button onClick={handleBlock} className="p-2 rounded-lg border hover:bg-muted transition text-muted-foreground" title={ts('block')}>
                  <Ban size={16} />
                </button>
                <button onClick={() => setShowReport(true)} className="p-2 rounded-lg border hover:bg-muted transition text-muted-foreground" title={ts('report')}>
                  <Flag size={16} />
                </button>
                <button className="flex items-center gap-1.5 px-3 py-2 rounded-lg border hover:bg-rose-50 hover:text-rose-500 hover:border-rose-200 transition text-sm font-medium">
                  <Heart size={14} /> Like
                </button>
                <a href={`/chat?with=${id}`} className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition">
                  <MessageCircle size={14} /> {t('editProfile').includes('Edit') ? 'Message' : 'Message'}
                </a>
              </div>
            )}
          </div>

          <h1 className="text-xl font-bold">{user.nickname}, {getAge(user.birthDate)}</h1>
          <p className="text-sm text-muted-foreground">
            {user.isOnline ? <span className="text-green-500">{t('online')}</span> : t('lastSeen')} · {user.city || 'Unknown location'}
          </p>
          {user.bio && <p className="mt-3 text-sm">{user.bio}</p>}

          {user.interests?.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {user.interests.map((i: string) => (
                <span key={i} className="px-2.5 py-1 rounded-full bg-muted text-xs font-medium">{i}</span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Public photos */}
      {publicPhotos.length > 0 && (
        <div className="bg-card border rounded-xl p-4">
          <h2 className="font-semibold mb-3">{t('photos')}</h2>
          <div className="grid grid-cols-3 gap-2">
            {publicPhotos.map(p => (
              <div key={p.id} className="aspect-square rounded-lg overflow-hidden bg-muted">
                <Image src={p.url} alt="" width={200} height={200} className="object-cover w-full h-full" />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Private photos */}
      {!isOwn && (
        <div className="bg-card border rounded-xl p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold">{t('privatePhotos')}</h2>
            {photoReqStatus === 'none' && (
              <button onClick={requestPhotos}
                className="flex items-center gap-1.5 text-sm text-primary hover:underline">
                <Lock size={14} /> {t('requestPhotos')}
              </button>
            )}
            {photoReqStatus === 'pending' && (
              <span className="text-sm text-muted-foreground">{t('requestSent')}</span>
            )}
            {photoReqStatus === 'approved' && (
              <span className="flex items-center gap-1 text-sm text-green-500">
                <CheckCircle size={14} /> {t('requestApproved')}
              </span>
            )}
          </div>
          {photoReqStatus !== 'approved' ? (
            <div className="h-20 bg-muted rounded-lg flex items-center justify-center">
              <Lock size={20} className="text-muted-foreground opacity-40" />
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2">
              {privatePhotos.map(p => (
                <div key={p.id} className="aspect-square rounded-lg overflow-hidden bg-muted">
                  <Image src={p.url} alt="" width={200} height={200} className="object-cover w-full h-full" />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Report modal */}
      {showReport && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-card rounded-2xl p-6 max-w-sm w-full shadow-2xl">
            <h3 className="font-semibold mb-4">{ts('report')}</h3>
            <div className="space-y-2 mb-4">
              {(['fake_profile','spam','harassment','inappropriate','other'] as const).map(r => (
                <label key={r} className="flex items-center gap-2 text-sm cursor-pointer">
                  <input type="radio" name="reason" value={r} checked={reportReason === r}
                    onChange={() => setReportReason(r)} />
                  {ts(`reportReasons.${r}` as any)}
                </label>
              ))}
            </div>
            <div className="flex gap-2">
              <button onClick={() => setShowReport(false)}
                className="flex-1 py-2 rounded-lg border text-sm hover:bg-muted transition">{ts('cancel')}</button>
              <button onClick={handleReport} disabled={!reportReason}
                className="flex-1 py-2 rounded-lg bg-destructive text-destructive-foreground text-sm hover:opacity-90 transition disabled:opacity-50">
                {ts('submit')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
