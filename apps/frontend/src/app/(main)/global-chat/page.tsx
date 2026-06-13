'use client';

import { useEffect, useState, useRef } from 'react';
import { useTranslations } from 'next-intl';
import { Send, Loader2 } from 'lucide-react';
import Image from 'next/image';
import api from '@/lib/api';
import { getSocket } from '@/lib/socket';
import { useAuthStore } from '@/store/auth.store';
import { formatDistanceToNow } from 'date-fns';

interface Channel { id: string; name: string; description: string; }
interface Message { id: string; senderId: string; sender: any; content: string; createdAt: string; }

const CHANNEL_ICONS: Record<string, string> = {
  general: '💬', dating: '💕', friendship: '🤝', travel: '✈️', gaming: '🎮',
};

export default function GlobalChatPage() {
  const t = useTranslations('globalChat');
  const { user } = useAuthStore();
  const [channels, setChannels] = useState<Channel[]>([]);
  const [activeChannel, setActiveChannel] = useState<Channel | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api.get('/global-chat/channels').then(({ data }) => {
      setChannels(data.data);
      if (data.data.length > 0) switchChannel(data.data[0]);
    });

    const socket = getSocket();
    socket.on('global_message', (msg: Message) => {
      setMessages(prev => [...prev, msg]);
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    });
    return () => { socket.off('global_message'); };
  }, []);

  async function switchChannel(ch: Channel) {
    setActiveChannel(ch);
    setLoading(true);
    const socket = getSocket();
    socket.emit('join_channel', { channelId: ch.id });
    const { data } = await api.get(`/global-chat/channels/${ch.id}/messages`);
    setMessages(data.data);
    setLoading(false);
    setTimeout(() => endRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
  }

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim() || !activeChannel) return;
    const content = input; setInput('');
    await api.post(`/global-chat/channels/${activeChannel.id}/messages`, { content });
  }

  return (
    <div className="h-[calc(100vh-8rem)] flex border rounded-xl overflow-hidden bg-card">
      {/* Channel sidebar */}
      <div className="w-56 border-r flex flex-col shrink-0">
        <div className="p-4 border-b font-semibold text-sm">{t('channels')}</div>
        <div className="flex-1 overflow-y-auto py-2">
          {channels.map(ch => (
            <button key={ch.id} onClick={() => switchChannel(ch)}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-sm hover:bg-muted transition text-left rounded-lg mx-1 ${
                activeChannel?.id === ch.id ? 'bg-primary/10 text-primary font-medium' : 'text-muted-foreground'
              }`}>
              <span className="text-base">{CHANNEL_ICONS[ch.name] ?? '💬'}</span>
              <span className="capitalize">{ch.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 flex flex-col">
        {activeChannel && (
          <div className="p-4 border-b flex items-center gap-2">
            <span className="text-lg">{CHANNEL_ICONS[activeChannel.name] ?? '💬'}</span>
            <div>
              <div className="font-semibold capitalize">{activeChannel.name}</div>
              <div className="text-xs text-muted-foreground">{activeChannel.description}</div>
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {loading ? (
            <div className="flex justify-center py-8"><Loader2 className="animate-spin text-muted-foreground" /></div>
          ) : messages.map(msg => (
            <div key={msg.id} className={`flex items-start gap-2.5 ${msg.senderId === user?.id ? 'flex-row-reverse' : ''}`}>
              <div className="shrink-0">
                {msg.sender?.avatarUrl
                  ? <Image src={msg.sender.avatarUrl} alt="" width={32} height={32} className="rounded-full object-cover" />
                  : <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary text-xs font-bold">
                      {msg.sender?.nickname?.[0]?.toUpperCase()}
                    </div>
                }
              </div>
              <div className={`max-w-sm ${msg.senderId === user?.id ? 'items-end' : 'items-start'} flex flex-col gap-0.5`}>
                <span className="text-xs text-muted-foreground">{msg.sender?.nickname}</span>
                <div className={`px-3 py-2 rounded-2xl text-sm ${
                  msg.senderId === user?.id
                    ? 'bg-primary text-primary-foreground rounded-br-sm'
                    : 'bg-muted rounded-bl-sm'
                }`}>
                  {msg.content}
                </div>
                <span className="text-[10px] text-muted-foreground">
                  {formatDistanceToNow(new Date(msg.createdAt), { addSuffix: true })}
                </span>
              </div>
            </div>
          ))}
          <div ref={endRef} />
        </div>

        <form onSubmit={sendMessage} className="p-3 border-t flex gap-2">
          <input value={input} onChange={(e) => setInput(e.target.value)}
            placeholder={activeChannel ? `Message #${activeChannel.name}` : t('typeMessage')}
            className="flex-1 px-3 py-2 rounded-lg border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
          <button type="submit" disabled={!input.trim()}
            className="p-2.5 rounded-lg bg-primary text-primary-foreground hover:opacity-90 transition disabled:opacity-40">
            <Send size={16} />
          </button>
        </form>
      </div>
    </div>
  );
}
