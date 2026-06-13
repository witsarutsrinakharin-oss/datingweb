'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { MapPin, MessageCircle, Users, Heart, Loader2 } from 'lucide-react';
import api from '@/lib/api';
import { useAuthStore } from '@/store/auth.store';
import { getAge } from '@/lib/utils';

interface NearbyUser {
  userId: string;
  distance: string;
  user?: any;
}

export default function DashboardPage() {
  const { user } = useAuthStore();
  const tl = useTranslations('location');
  const tn = useTranslations('nearby');

  const [nearbyUsers, setNearbyUsers] = useState<NearbyUser[]>([]);
  const [locationState, setLocationState] = useState<'idle' | 'loading' | 'granted' | 'denied'>('idle');
  const [showPermDialog, setShowPermDialog] = useState(false);

  useEffect(() => {
    const hasLocation = localStorage.getItem('location_granted');
    if (hasLocation === 'true') {
      setLocationState('granted');
      requestLocation();
    } else if (hasLocation === 'false') {
      setLocationState('denied');
    } else {
      setShowPermDialog(true);
    }
  }, []);

  function requestLocation() {
    setLocationState('loading');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          await api.post('/location', { lat: pos.coords.latitude, lng: pos.coords.longitude });
          localStorage.setItem('location_granted', 'true');
          setLocationState('granted');
          setShowPermDialog(false);
          const { data } = await api.get('/location/nearby?radius=10');
          // For each nearby user, fetch their profile
          const users = await Promise.all(
            data.data.slice(0, 12).map(async (n: NearbyUser) => {
              const res = await api.get(`/users/${n.userId}`);
              return { ...n, user: res.data.data };
            })
          );
          setNearbyUsers(users);
        } catch {}
      },
      () => {
        localStorage.setItem('location_granted', 'false');
        setLocationState('denied');
        setShowPermDialog(false);
      },
    );
  }

  return (
    <div className="space-y-6">
      {/* Location permission dialog */}
      {showPermDialog && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-card rounded-2xl p-6 max-w-sm w-full shadow-2xl text-center">
            <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <MapPin size={28} className="text-primary" />
            </div>
            <h3 className="text-lg font-semibold mb-2">{tl('permissionTitle')}</h3>
            <p className="text-sm text-muted-foreground mb-6">{tl('permissionDesc')}</p>
            <div className="grid grid-cols-2 gap-3">
              <button onClick={() => { setShowPermDialog(false); localStorage.setItem('location_granted', 'false'); setLocationState('denied'); }}
                className="py-2.5 rounded-lg border font-medium hover:bg-muted transition text-sm">
                {tl('notNow')}
              </button>
              <button onClick={requestLocation}
                className="py-2.5 rounded-lg bg-primary text-primary-foreground font-medium hover:opacity-90 transition text-sm">
                {tl('allow')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Welcome banner */}
      <div className="bg-gradient-to-r from-rose-500 to-pink-600 rounded-2xl p-6 text-white">
        <h2 className="text-xl font-bold">Welcome back, {user?.nickname}! 👋</h2>
        <p className="text-rose-100 text-sm mt-1">Discover people near you today.</p>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { icon: MapPin, label: 'Nearby', value: nearbyUsers.length, href: '/nearby', color: 'text-rose-500' },
          { icon: MessageCircle, label: 'Messages', value: '—', href: '/chat', color: 'text-blue-500' },
          { icon: Globe2, label: 'Global Chat', value: '5 channels', href: '/global-chat', color: 'text-purple-500' },
          { icon: Heart, label: 'Likes', value: '—', href: '#', color: 'text-pink-500' },
        ].map(({ icon: Icon, label, value, href, color }) => (
          <Link key={label} href={href}
            className="bg-card border rounded-xl p-4 hover:shadow-md transition group">
            <Icon size={20} className={`${color} mb-2`} />
            <div className="text-lg font-bold">{value}</div>
            <div className="text-xs text-muted-foreground">{label}</div>
          </Link>
        ))}
      </div>

      {/* Nearby people */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-lg">{tn('title')}</h3>
          <Link href="/nearby" className="text-sm text-primary hover:underline">See all</Link>
        </div>

        {locationState === 'loading' && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="animate-spin text-primary mr-2" />
            <span className="text-muted-foreground text-sm">Finding people nearby...</span>
          </div>
        )}

        {locationState === 'denied' && (
          <div className="bg-muted rounded-xl p-6 text-center text-muted-foreground text-sm">
            <MapPin size={24} className="mx-auto mb-2 opacity-40" />
            {tl('required')}
          </div>
        )}

        {locationState === 'granted' && nearbyUsers.length === 0 && (
          <div className="bg-muted rounded-xl p-6 text-center text-muted-foreground text-sm">
            {tn('noResults')}
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {nearbyUsers.map(({ userId, distance, user: u }) => u && (
            <Link key={userId} href={`/profile/${userId}`}
              className="bg-card border rounded-xl overflow-hidden hover:shadow-md transition group">
              <div className="aspect-square relative bg-muted">
                {u.avatarUrl
                  ? <Image src={u.avatarUrl} alt={u.nickname} fill className="object-cover" />
                  : <div className="absolute inset-0 flex items-center justify-center text-2xl font-bold text-muted-foreground">
                      {u.nickname?.[0]?.toUpperCase()}
                    </div>
                }
                {u.isOnline && (
                  <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-green-400 rounded-full border-2 border-card" />
                )}
              </div>
              <div className="p-2">
                <div className="font-medium text-xs truncate">{u.nickname}</div>
                <div className="text-[11px] text-muted-foreground">
                  {getAge(u.birthDate)} · {distance}
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

function Globe2({ size, className }: { size: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/>
      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
    </svg>
  );
}
