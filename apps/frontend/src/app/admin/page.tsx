'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/auth.store';
import { Loader2, Ban, Flag, CheckCircle } from 'lucide-react';
import api from '@/lib/api';

export default function AdminPage() {
  const { user } = useAuthStore();
  const router = useRouter();
  const [reports, setReports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) { router.replace('/login'); return; }
    if (user.role !== 'admin') { router.replace('/dashboard'); return; }
    api.get('/admin/reports').then(({ data }) => {
      setReports(data.data);
      setLoading(false);
    });
  }, [user]);

  async function handleBan(userId: string) {
    await api.patch(`/admin/users/${userId}/ban`);
    alert('User banned');
  }

  async function resolveReport(reportId: string) {
    await api.patch(`/admin/reports/${reportId}`, { status: 'resolved' });
    setReports(r => r.map(rep => rep.id === reportId ? { ...rep, status: 'resolved' } : rep));
  }

  if (loading) return <div className="flex justify-center py-16"><Loader2 className="animate-spin text-primary" /></div>;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Flag size={20} className="text-destructive" />
        <h1 className="text-2xl font-bold">Admin — Reports Queue</h1>
      </div>

      {reports.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">No pending reports</div>
      ) : (
        <div className="space-y-3">
          {reports.map(rep => (
            <div key={rep.id} className={`bg-card border rounded-xl p-4 flex items-start gap-4 ${
              rep.status === 'resolved' ? 'opacity-50' : ''
            }`}>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                    rep.status === 'pending' ? 'bg-yellow-100 text-yellow-700' : 'bg-green-100 text-green-700'
                  }`}>{rep.status}</span>
                  <span className="text-xs text-muted-foreground capitalize">{rep.reason.replace('_', ' ')}</span>
                </div>
                <p className="text-sm font-medium">
                  Reported: <span className="text-muted-foreground">{rep.reported?.nickname || rep.reportedId}</span>
                </p>
                <p className="text-sm text-muted-foreground">
                  By: {rep.reporter?.nickname || rep.reporterId}
                </p>
                {rep.description && <p className="text-xs text-muted-foreground mt-1">{rep.description}</p>}
              </div>
              {rep.status === 'pending' && (
                <div className="flex flex-col gap-2 shrink-0">
                  <button onClick={() => resolveReport(rep.id)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-green-50 text-green-700 text-xs font-medium hover:bg-green-100 transition">
                    <CheckCircle size={12} /> Resolve
                  </button>
                  <button onClick={() => handleBan(rep.reportedId)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-50 text-red-700 text-xs font-medium hover:bg-red-100 transition">
                    <Ban size={12} /> Ban User
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
