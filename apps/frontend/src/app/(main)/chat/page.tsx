'use client';

import { useEffect, useState, useRef } from 'react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { Send, Loader2, MessageCircle } from 'lucide-react';
import api from '@/lib/api';
import { getSocket } from '@/lib/socket';
import { useAuthStore } from '@/store/auth.store';
import { formatDistanceToNow } from 'date-fns';

interface Conversation { id: string; participants: any[]; messages: any[]; updatedAt: string; }
interface Message { id: string; senderId: string; content: string; imageUrl?: string; isRead: boolean; createdAt: string; }

export default function ChatPage() {
  const t = useTranslations('chat');
  const { user } = useAuthStore();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [active, setActive] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const [loading, setLoading] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeout = useRef<NodeJS.Timeout>();

  useEffect(() => {
    api.get('/conversations').then(({ data }) => {
      setConversations(data.data);
      setLoading(false);
    });

    const socket = getSocket();
    socket.on('new_message', (msg: Message) => {
      setMessages((prev) => [...prev, msg]);
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    });
    socket.on('typing', ({ userId, isTyping }: any) => {
      if (userId !== user?.id) setTyping(isTyping);
    });

    return () => { socket.off('new_message'); socket.off('typing'); };
  }, []);

  async function openConversation(id: string) {
    setActive(id);
    const socket = getSocket();
    socket.emit('join_conversation', { conversationId: id });
    const { data } = await api.get(`/conversations/${id}/messages`);
    setMessages(data.data);
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim() || !active) return;
    const content = input;
    setInput('');
    await api.post(`/conversations/${active}/messages`, { content });
  }

  function handleTyping() {
    const socket = getSocket();
    if (active) socket.emit('typing_start', { conversationId: active });
    clearTimeout(typingTimeout.current);
    typingTimeout.current = setTimeout(() => {
      if (active) socket.emit('typing_stop', { conversationId: active });
    }, 2000);
  }

  const activeConv = conversations.find(c => c.id === active);
  const otherUser = activeConv?.participants.find((p: any) => p.id !== user?.id);

  return (
    <div className="h-[calc(100vh-8rem)] flex border rounded-xl overflow-hidden bg-card">
      {/* Conversation list */}
      <div className="w-72 border-r flex flex-col shrink-0">
        <div className="p-4 border-b font-semibold">{t('title')}</div>
        {loading ? (
          <div className="flex-1 flex items-center justify-center"><Loader2 className="animate-spin text-muted-foreground" /></div>
        ) : conversations.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-4 text-muted-foreground text-sm">
            <MessageCircle size={32} className="mb-2 opacity-30" />
            {t('noConversations')}
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto">
            {conversations.map(conv => {
              const other = conv.participants.find((p: any) => p.id !== user?.id);
              const lastMsg = conv.messages?.[conv.messages.length - 1];
              return (
                <button key={conv.id} onClick={() => openConversation(conv.id)}
                  className={`w-full flex items-center gap-3 p-3 hover:bg-muted transition text-left ${active === conv.id ? 'bg-primary/5' : ''}`}>
                  <div className="relative shrink-0">
                    {other?.avatarUrl
                      ? <Image src={other.avatarUrl} alt="" width={40} height={40} className="rounded-full object-cover" />
                      : <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold text-sm">
                          {other?.nickname?.[0]?.toUpperCase()}
                        </div>
                    }
                    {other?.isOnline && <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-400 rounded-full border border-card" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-sm">{other?.nickname}</div>
                    <div className="text-xs text-muted-foreground truncate">{lastMsg?.content || '...'}</div>
                  </div>
                  <div className="text-[10px] text-muted-foreground shrink-0">
                    {conv.updatedAt ? formatDistanceToNow(new Date(conv.updatedAt), { addSuffix: true }) : ''}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Message panel */}
      {active ? (
        <div className="flex-1 flex flex-col">
          {/* Header */}
          <div className="p-4 border-b flex items-center gap-3">
            {otherUser?.avatarUrl
              ? <Image src={otherUser.avatarUrl} alt="" width={36} height={36} className="rounded-full object-cover" />
              : <div className="w-9 h-9 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold text-sm">
                  {otherUser?.nickname?.[0]?.toUpperCase()}
                </div>
            }
            <div>
              <div className="font-semibold text-sm">{otherUser?.nickname}</div>
              <div className="text-xs text-muted-foreground">
                {otherUser?.isOnline ? <span className="text-green-500">{t('online')}</span> : t('offline')}
              </div>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {messages.map(msg => (
              <div key={msg.id} className={`flex ${msg.senderId === user?.id ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-xs px-3 py-2 rounded-2xl text-sm ${
                  msg.senderId === user?.id
                    ? 'bg-primary text-primary-foreground rounded-br-sm'
                    : 'bg-muted rounded-bl-sm'
                }`}>
                  {msg.content}
                  <div className={`text-[10px] mt-0.5 ${msg.senderId === user?.id ? 'text-primary-foreground/60' : 'text-muted-foreground'}`}>
                    {formatDistanceToNow(new Date(msg.createdAt), { addSuffix: true })}
                  </div>
                </div>
              </div>
            ))}
            {typing && (
              <div className="flex justify-start">
                <div className="bg-muted rounded-2xl rounded-bl-sm px-3 py-2">
                  <span className="text-xs text-muted-foreground">{t('typing')}</span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <form onSubmit={sendMessage} className="p-3 border-t flex gap-2">
            <input value={input} onChange={(e) => { setInput(e.target.value); handleTyping(); }}
              placeholder={t('typeMessage')}
              className="flex-1 px-3 py-2 rounded-lg border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary" />
            <button type="submit" disabled={!input.trim()}
              className="p-2.5 rounded-lg bg-primary text-primary-foreground hover:opacity-90 transition disabled:opacity-40">
              <Send size={16} />
            </button>
          </form>
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center text-muted-foreground text-sm">
          Select a conversation to start chatting
        </div>
      )}
    </div>
  );
}
