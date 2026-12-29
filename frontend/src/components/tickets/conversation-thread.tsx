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
              <div className="flex-1 h-px bg-[#DCE1E7]" />
              <span className="text-[11px] text-[#6B7280] px-2.5 py-0.5 rounded-md bg-[#F6F7F9] border border-[#DCE1E7] whitespace-nowrap">
                {msg.body}
              </span>
              <div className="flex-1 h-px bg-[#DCE1E7]" />
            </div>
          );
        }

        return (
          <div key={msg.id} className={cn('flex gap-3', isOwn ? 'flex-row-reverse' : 'flex-row')}>
            <div className="flex-shrink-0">
              <div
                className={cn(
                  'w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold text-white',
                  msg.sender_type === 'agent' ? 'bg-[#0F3D6E]' : 'bg-[#4B5563]'
                )}
              >
                {msg.sender?.name?.charAt(0) ?? '?'}
              </div>
            </div>

            <div className={cn('max-w-[78%] space-y-1 flex flex-col', isOwn ? 'items-end' : 'items-start')}>
              <div className={cn('flex items-center gap-2 text-[11px] text-[#6B7280]', isOwn ? 'flex-row-reverse' : 'flex-row')}>
                <span className="font-medium text-[#374151]">{msg.sender?.name ?? 'Pengguna'}</span>
                <span suppressHydrationWarning className="tabular">{formatDateTime(msg.created_at)}</span>
                {msg.source === 'whatsapp' && <Smartphone className="w-3 h-3 text-[#047857]" />}
                {msg.source === 'web' && <Globe className="w-3 h-3 text-[#0F3D6E]" />}
              </div>

              <div
                className={cn(
                  'px-4 py-2.5 rounded-lg text-sm leading-relaxed border',
                  isInternal
                    ? 'bg-[#FEF3C7] border-[#F59E0B]/40 text-[#92400E]'
                    : isOwn
                      ? 'bg-[#EAF1F8] border-[#B8CFE6] text-[#111827]'
                      : 'bg-white border-[#DCE1E7] text-[#111827]'
                )}
              >
                {isInternal && (
                  <div className="flex items-center gap-1.5 mb-1.5 text-[11px] text-[#92400E] font-semibold">
                    <Lock className="w-3 h-3" />
                    Catatan internal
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
