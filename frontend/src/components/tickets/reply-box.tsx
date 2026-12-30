'use client';

import { useState } from 'react';
import { Send, Lock, Globe } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ReplyBoxProps {
  ticketId: number;
  allowInternal?: boolean;
  onSend?: (body: string, isInternal: boolean) => Promise<void> | void;
}

export function ReplyBox({ ticketId: _ticketId, allowInternal = true, onSend }: ReplyBoxProps) {
  const [body, setBody] = useState('');
  const [isInternal, setIsInternal] = useState(false);
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!body.trim() || sending) return;
    setSending(true);
    try {
      await onSend?.(body, isInternal);
      setBody('');
    } finally {
      setSending(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      {allowInternal && (
        <div className="flex border-b border-[#DCE1E7] gap-5" role="tablist">
          <button
            type="button"
            id="reply-public-btn"
            role="tab"
            aria-selected={!isInternal}
            onClick={() => setIsInternal(false)}
            className={cn(
              'pb-2 text-xs font-medium inline-flex items-center gap-1.5 border-b-2 transition-colors',
              !isInternal
                ? 'border-[#0F3D6E] text-[#0F3D6E] font-semibold'
                : 'border-transparent text-[#6B7280] hover:text-[#111827]'
            )}
          >
            <Globe className="w-3.5 h-3.5" />
            Balasan publik
          </button>
          <button
            type="button"
            id="reply-internal-btn"
            role="tab"
            aria-selected={isInternal}
            onClick={() => setIsInternal(true)}
            className={cn(
              'pb-2 text-xs font-medium inline-flex items-center gap-1.5 border-b-2 transition-colors',
              isInternal
                ? 'border-[#B45309] text-[#B45309] font-semibold'
                : 'border-transparent text-[#6B7280] hover:text-[#111827]'
            )}
          >
            <Lock className="w-3.5 h-3.5" />
            Catatan internal
          </button>
        </div>
      )}

      <div
        className={cn(
          'rounded-lg border transition-colors',
          isInternal ? 'border-[#F59E0B]/50 bg-[#FFFBEB]' : 'border-[#DCE1E7] bg-white'
        )}
      >
        <textarea
          id="reply-box-textarea"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          onKeyDown={(e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
              e.preventDefault();
              handleSubmit(e as unknown as React.FormEvent);
            }
          }}
          placeholder={
            isInternal
              ? 'Tulis catatan internal (hanya terlihat oleh Penanggung Jawab / Admin)...'
              : 'Tulis balasan...'
          }
          rows={4}
          className="w-full bg-transparent px-4 pt-3 text-sm text-[#111827] placeholder:text-[#9CA3AF] resize-none focus:outline-none"
        />
        <div className="flex items-center justify-between px-4 pb-3 pt-2 border-t border-[#EFF2F5]">
          <span className={cn('text-[11px]', isInternal ? 'text-[#92400E]' : 'text-[#6B7280]')}>
            {isInternal ? 'Hanya Penanggung Jawab / Admin yang dapat melihat catatan ini' : 'Ctrl+Enter untuk mengirim'}
          </span>
          <button
            type="submit"
            id="send-reply-btn"
            disabled={!body.trim() || sending}
            className={cn(
              'inline-flex items-center gap-1.5 h-9 px-4 rounded-md text-xs font-semibold text-white transition-colors disabled:opacity-50',
              isInternal ? 'bg-[#B45309] hover:bg-[#92400E]' : 'bg-[#0F3D6E] hover:bg-[#0B2E54]'
            )}
          >
            <Send className="w-3.5 h-3.5" />
            {sending ? 'Mengirim...' : isInternal ? 'Simpan catatan' : 'Kirim balasan'}
          </button>
        </div>
      </div>
    </form>
  );
}
