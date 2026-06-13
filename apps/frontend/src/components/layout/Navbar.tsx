'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import {
  Compass, MapPin, MessageCircle, Globe, Bell, User, Settings, LogOut, Menu, X,
} from 'lucide-react';
import { useState } from 'react';
import { useAuthStore } from '@/store/auth.store';
import { useNotificationsStore } from '@/store/notifications.store';
import { disconnectSocket } from '@/lib/socket';
import api from '@/lib/api';
import Image from 'next/image';

const navItems = [
  { href: '/dashboard', icon: Compass, key: 'discover' },
  { href: '/nearby', icon: MapPin, key: 'nearby' },
  { href: '/chat', icon: MessageCircle, key: 'messages' },
  { href: '/global-chat', icon: Globe, key: 'globalChat' },
];

export default function Navbar() {
  const t = useTranslations('nav');
  const pathname = usePathname();
  const router = useRouter();
  const { user, clearAuth } = useAuthStore();
  const { unreadCount } = useNotificationsStore();
  const [mobileOpen, setMobileOpen] = useState(false);

  async function handleLogout() {
    try { await api.post('/auth/logout'); } catch {}
    disconnectSocket();
    clearAuth();
    router.replace('/login');
  }

  return (
    <header className="sticky top-0 z-50 bg-card/80 backdrop-blur border-b">
      <div className="max-w-7xl mx-auto px-4 flex items-center justify-between h-14">
        <Link href="/dashboard" className="font-bold text-lg bg-gradient-to-r from-rose-500 to-pink-600 bg-clip-text text-transparent">
          ConnectNear
        </Link>

        {/* Desktop nav */}
        <nav className="hidden md:flex items-center gap-1">
          {navItems.map(({ href, icon: Icon, key }) => (
            <Link key={href} href={href}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition hover:bg-muted ${
                pathname.startsWith(href) ? 'bg-primary/10 text-primary' : 'text-muted-foreground'
              }`}>
              <Icon size={16} />
              {t(key as any)}
            </Link>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-2">
          <Link href="/notifications" className="relative p-2 rounded-lg hover:bg-muted transition">
            <Bell size={18} className="text-muted-foreground" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 w-4 h-4 bg-primary text-primary-foreground text-[10px] rounded-full flex items-center justify-center">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </Link>

          <div className="relative group">
            <button className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-muted transition">
              {user?.avatarUrl
                ? <Image src={user.avatarUrl} alt="" width={28} height={28} className="rounded-full object-cover" />
                : <div className="w-7 h-7 rounded-full bg-primary/20 flex items-center justify-center text-primary text-xs font-bold">
                    {user?.nickname?.[0]?.toUpperCase()}
                  </div>
              }
            </button>
            <div className="absolute right-0 mt-1 w-48 bg-card border rounded-xl shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all">
              <Link href={`/profile/${user?.id}`}
                className="flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-muted rounded-t-xl">
                <User size={14} /> {t('profile')}
              </Link>
              <Link href="/settings"
                className="flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-muted">
                <Settings size={14} /> {t('settings')}
              </Link>
              <button onClick={handleLogout}
                className="flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-muted rounded-b-xl text-destructive w-full text-left">
                <LogOut size={14} /> {t('logout')}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile hamburger */}
        <button className="md:hidden p-2" onClick={() => setMobileOpen(!mobileOpen)}>
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="md:hidden border-t bg-card px-4 pb-4">
          {navItems.map(({ href, icon: Icon, key }) => (
            <Link key={href} href={href} onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-2 py-2.5 text-sm font-medium ${
                pathname.startsWith(href) ? 'text-primary' : 'text-muted-foreground'
              }`}>
              <Icon size={16} /> {t(key as any)}
            </Link>
          ))}
          <div className="border-t mt-2 pt-2">
            <Link href="/settings" onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2 py-2 text-sm text-muted-foreground">
              <Settings size={16} /> {t('settings')}
            </Link>
            <button onClick={handleLogout}
              className="flex items-center gap-2 py-2 text-sm text-destructive">
              <LogOut size={16} /> {t('logout')}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
