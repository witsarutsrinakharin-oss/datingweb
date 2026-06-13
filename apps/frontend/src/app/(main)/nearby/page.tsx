'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { Loader2, SlidersHorizontal, MessageCircle, Heart } from 'lucide-react';
import api from '@/lib/api';
import { getAge } from '@/lib/utils';

interface NearbyUser { userId: string; distance: string; user?: any; }

export default function NearbyPage() {
  const t = useTranslations('nearby');
  const [users, setUsers] = useState<NearbyUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({ radius: '10', gender: '', minAge: '18', maxAge: '60', onlineOnly: false });

  async function load() {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        radius: filters.radius,
        ...(filters.gender && { gender: filters.gender }),
        min_age: filters.minAge,
        max_age: filters.maxAge,
        ...(filters.onlineOnly && { online_only: 'true' }),
      });
      const { data } = await api.get(`/location/nearby?${params}`);
      const enriched = await Promise.all(
        data.data.map(async (n: NearbyUser) => {
          const res = await api.get(`/users/${n.userId}`);
          return { ...n, user: res.data.data };
        })
      );
      setUsers(enriched);
    } catch {} finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t('title')}</h1>
        <button onClick={() => setShowFilters(!showFilters)}
          className="flex items-center gap-2 px-3 py-2 rounded-lg border hover:bg-muted transition text-sm">
          <SlidersHorizontal size={14} /> {t('filters')}
        </button>
      </div>

      {showFilters && (
        <div className="bg-card border rounded-xl p-4 grid grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <label className="text-xs font-medium text-muted-foreground">{t('radius')} (km)</label>
            <select value={filters.radius} onChange={e => setFilters(f => ({...f, radius: e.target.value}))}
              className="mt-1 w-full px-2 py-1.5 text-sm rounded-lg border bg-background">
              {['5','10','25','50','100'].map(v => <option key={v} value={v}>{v} km</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground">{t('gender')}</label>
            <select value={filters.gender} onChange={e => setFilters(f => ({...f, gender: e.target.value}))}
              className="mt-1 w-full px-2 py-1.5 text-sm rounded-lg border bg-background">
              <option value="">All</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="non_binary">Non-binary</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground">{t('ageRange')}</label>
            <div className="flex gap-1 mt-1">
              <input type="number" value={filters.minAge} onChange={e => setFilters(f => ({...f, minAge: e.target.value}))}
                min="18" max="80" className="w-full px-2 py-1.5 text-sm rounded-lg border bg-background" />
              <span className="py-1.5 text-sm text-muted-foreground">–</span>
              <input type="number" value={filters.maxAge} onChange={e => setFilters(f => ({...f, maxAge: e.target.value}))}
                min="18" max="80" className="w-full px-2 py-1.5 text-sm rounded-lg border bg-background" />
            </div>
          </div>
          <div className="flex items-end">
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input type="checkbox" checked={filters.onlineOnly} onChange={e => setFilters(f => ({...f, onlineOnly: e.target.checked}))} className="rounded" />
              {t('onlineOnly')}
            </label>
          </div>
          <div className="col-span-2 md:col-span-4">
            <button onClick={load} className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition">
              Apply Filters
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="animate-spin text-primary" size={28} /></div>
      ) : users.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">{t('noResults')}</div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {users.map(({ userId, distance, user: u }) => u && (
            <div key={userId} className="bg-card border rounded-xl overflow-hidden hover:shadow-md transition">
              <Link href={`/profile/${userId}`} className="block">
                <div className="aspect-[4/5] relative bg-muted">
                  {u.avatarUrl
                    ? <Image src={u.avatarUrl} alt={u.nickname} fill className="object-cover" />
                    : <div className="absolute inset-0 flex items-center justify-center text-4xl font-bold text-muted-foreground">
                        {u.nickname?.[0]?.toUpperCase()}
                      </div>
                  }
                  {u.isOnline && (
                    <span className="absolute top-2 right-2 w-3 h-3 bg-green-400 rounded-full border-2 border-card" />
                  )}
                  <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/60 to-transparent p-3">
                    <div className="text-white font-semibold text-sm">{u.nickname}, {getAge(u.birthDate)}</div>
                    <div className="text-white/70 text-xs">{distance}</div>
                  </div>
                </div>
              </Link>
              <div className="p-2 flex gap-2">
                <Link href={`/chat?with=${userId}`}
                  className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg bg-primary/10 text-primary text-xs font-medium hover:bg-primary/20 transition">
                  <MessageCircle size={12} /> {t('startChat')}
                </Link>
                <button className="p-1.5 rounded-lg hover:bg-rose-50 hover:text-rose-500 transition text-muted-foreground">
                  <Heart size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
