'use client';
import { TicketMessage } from '@/lib/types';
import { formatDateTime } from '@/lib/utils';
import { Lock, Globe, Smartphone } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ConversationThreadProps {
  messages: TicketMessage[];
  currentUserId: number;
}

export function ConversationThread({ messages, currentUserId }: ConversationThreadProps) {
  return (
    <div className="space-y-4">
      {messages.map((msg) => {
        const isOwn = msg.sender_id === currentUserId;
        const isSystem = msg.sender_type === 'system';
        const isInternal = msg.is_internal;

        if (isSystem) {
          return (
            <div key={msg.id} className="flex items-center gap-3">
              <div className="flex-1 h-px bg-white/[0.06]" />
              <span className="text-[10px] text-slate-500 px-2 py-0.5 rounded-full bg-white/[0.03] border border-white/[0.06] whitespace-nowrap">
                {msg.body}
              </span>
              <div className="flex-1 h-px bg-white/[0.06]" />
            </div>
          );
        }

        return (
          <div
            key={msg.id}
            className={cn('flex gap-3', isOwn ? 'flex-row-reverse' : 'flex-row')}
          >
            {/* Avatar */}
            <div className="flex-shrink-0">
              <div className={cn(
                'w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold text-white',
                msg.sender_type === 'agent'
                  ? 'bg-gradient-to-br from-sky-500 to-blue-600'
                  : 'bg-gradient-to-br from-purple-500 to-pink-500'
              )}>
                {msg.sender?.name?.charAt(0) ?? '?'}
              </div>
            </div>

            {/* Bubble */}
            <div className={cn('max-w-[75%] space-y-1', isOwn ? 'items-end' : 'items-start', 'flex flex-col')}>
              {/* Meta */}
              <div className={cn('flex items-center gap-2 text-[10px] text-slate-500', isOwn ? 'flex-row-reverse' : 'flex-row')}>
                <span className="font-medium text-slate-400">{msg.sender?.name ?? 'WhatsApp User'}</span>
                <span>·</span>
                <span suppressHydrationWarning>{formatDateTime(msg.created_at)}</span>
                {msg.source === 'whatsapp' && <Smartphone className="w-2.5 h-2.5 text-emerald-500" />}
                {msg.source === 'web' && <Globe className="w-2.5 h-2.5 text-sky-500" />}
              </div>

              {/* Content */}
              <div className={cn(
                'px-4 py-2.5 rounded-2xl text-sm leading-relaxed',
                isInternal
                  ? 'bg-amber-500/10 border border-amber-500/20 text-amber-200/90 rounded-bl-sm'
                  : isOwn
                    ? 'bg-sky-500/20 border border-sky-500/20 text-white rounded-br-sm'
                    : 'bg-white/[0.05] border border-white/[0.08] text-slate-200 rounded-bl-sm'
              )}>
                {isInternal && (
                  <div className="flex items-center gap-1.5 mb-2 text-[10px] text-amber-400 font-semibold uppercase tracking-wide">
                    <Lock className="w-2.5 h-2.5" />
                    Internal Note
                  </div>
                )}
                <p className="whitespace-pre-wrap">{msg.body}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
