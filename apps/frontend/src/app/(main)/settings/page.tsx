'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Loader2, Save } from 'lucide-react';
import api from '@/lib/api';

interface Settings {
  shareLocation: boolean; showOnlineStatus: boolean; showDistance: boolean;
  allowPhotoRequests: boolean; allowDirectMessages: boolean;
  language: string; notificationsEnabled: boolean;
}

export default function SettingsPage() {
  const t = useTranslations('settings');
  const [settings, setSettings] = useState<Settings | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    api.get('/users/me/settings').then(({ data }) => setSettings(data.data));
  }, []);

  async function handleSave() {
    if (!settings) return;
    setSaving(true);
    try {
      await api.patch('/users/me/settings', settings);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } finally { setSaving(false); }
  }

  function toggle(key: keyof Settings) {
    setSettings(prev => prev ? { ...prev, [key]: !prev[key as any] } : null);
  }

  if (!settings) return <div className="flex justify-center py-16"><Loader2 className="animate-spin text-primary" /></div>;

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold">{t('title')}</h1>

      {/* Privacy */}
      <div className="bg-card border rounded-xl p-5 space-y-4">
        <h2 className="font-semibold">{t('privacy')}</h2>
        {([
          ['shareLocation', t('shareLocation')],
          ['showOnlineStatus', t('showOnlineStatus')],
          ['showDistance', t('showDistance')],
          ['allowPhotoRequests', t('allowPhotoRequests')],
          ['allowDirectMessages', t('allowDirectMessages')],
        ] as [keyof Settings, string][]).map(([key, label]) => (
          <div key={key} className="flex items-center justify-between">
            <span className="text-sm">{label}</span>
            <button onClick={() => toggle(key)} role="switch" aria-checked={settings[key] as boolean}
              className={`relative w-10 h-6 rounded-full transition ${settings[key] ? 'bg-primary' : 'bg-muted'}`}>
              <span className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${settings[key] ? 'translate-x-4' : 'translate-x-0'}`} />
            </button>
          </div>
        ))}
      </div>

      {/* Language */}
      <div className="bg-card border rounded-xl p-5 space-y-3">
        <h2 className="font-semibold">{t('language')}</h2>
        <div className="grid grid-cols-2 gap-2">
          {([['en', t('english')], ['th', t('thai')]] as [string, string][]).map(([code, label]) => (
            <button key={code} onClick={() => setSettings(s => s ? {...s, language: code} : null)}
              className={`py-2.5 rounded-lg border text-sm font-medium transition ${
                settings.language === code ? 'border-primary text-primary bg-primary/5' : 'hover:bg-muted'
              }`}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Notifications */}
      <div className="bg-card border rounded-xl p-5">
        <div className="flex items-center justify-between">
          <div>
            <div className="font-semibold">{t('notifications')}</div>
            <div className="text-xs text-muted-foreground mt-0.5">Receive push notifications</div>
          </div>
          <button onClick={() => toggle('notificationsEnabled')} role="switch" aria-checked={settings.notificationsEnabled}
            className={`relative w-10 h-6 rounded-full transition ${settings.notificationsEnabled ? 'bg-primary' : 'bg-muted'}`}>
            <span className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${settings.notificationsEnabled ? 'translate-x-4' : 'translate-x-0'}`} />
          </button>
        </div>
      </div>

      <button onClick={handleSave} disabled={saving}
        className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-medium hover:opacity-90 transition disabled:opacity-50 flex items-center justify-center gap-2">
        {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
        {saved ? 'Saved!' : t('title').includes('Setting') ? 'Save Settings' : 'Save'}
      </button>
    </div>
  );
}
