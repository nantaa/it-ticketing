'use client';
import { useState } from 'react';
import { Send, Lock, Globe, Paperclip } from 'lucide-react';
import { cn } from '@/lib/utils';
import { FileUpload, AttachedFile } from '@/components/ui/file-upload';

interface ReplyBoxProps {
  ticketId: number;
  onSend?: (body: string, isInternal: boolean) => void;
}

export function ReplyBox({ ticketId: _ticketId, onSend }: ReplyBoxProps) {
  const [body, setBody] = useState('');
  const [isInternal, setIsInternal] = useState(false);
  const [sending, setSending] = useState(false);
  const [attachments, setAttachments] = useState<AttachedFile[]>([]);
  const hasFileErrors = attachments.some((f) => f.status === 'error');
  const fileCount = attachments.filter((f) => f.status === 'pending').length;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!body.trim() || sending || hasFileErrors) return;
    setSending(true);
    try {
      await onSend?.(body, isInternal);
      setBody('');
      setAttachments([]);
    } catch {
      // Error handling is the parent's responsibility via the onSend callback
    } finally {
      setSending(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      {/* Type toggle */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          id="reply-public-btn"
          onClick={() => setIsInternal(false)}
          className={cn(
            'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all',
            !isInternal
              ? 'bg-sky-500/15 text-sky-400 border border-sky-500/20'
              : 'text-slate-500 hover:text-slate-300 border border-white/5 hover:border-white/10'
          )}
        >
          <Globe className="w-3 h-3" />
          Public Reply
        </button>
        <button
          type="button"
          id="reply-internal-btn"
          onClick={() => setIsInternal(true)}
          className={cn(
            'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all',
            isInternal
              ? 'bg-amber-500/15 text-amber-400 border border-amber-500/20'
              : 'text-slate-500 hover:text-slate-300 border border-white/5 hover:border-white/10'
          )}
        >
          <Lock className="w-3 h-3" />
          Internal Note
        </button>
      </div>

      {/* Text area */}
      <div className={cn(
        'rounded-xl border transition-colors',
        isInternal
          ? 'border-amber-500/20 bg-amber-500/5'
          : 'border-white/10 bg-white/[0.03]'
      )}>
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
              ? 'Write an internal note (only visible to agents)...'
              : 'Write a reply...'
          }
          rows={4}
          className="w-full bg-transparent px-4 pt-3 text-sm text-slate-200 placeholder:text-slate-600 resize-none focus:outline-none"
        />
        {/* Compact file attachment area */}
        <div className={cn('px-3 pb-2 border-t', isInternal ? 'border-amber-500/10' : 'border-white/[0.05]')}>
          <div className="pt-2">
            <FileUpload
              onChange={setAttachments}
              maxFiles={5}
              maxSizeMB={10}
              compact
              label={`Attach files${fileCount > 0 ? ` (${fileCount} selected)` : ''}`}
            />
          </div>
        </div>
        <div className="flex items-center justify-between px-3 pb-3">
          <span className={cn('text-[10px]', isInternal ? 'text-amber-500/60' : 'text-slate-600')}>
            {isInternal ? '🔒 Only agents can see this' : 'Ctrl+Enter to send'}
          </span>
          <button
            type="submit"
            id="send-reply-btn"
            disabled={!body.trim() || sending || hasFileErrors}
            className={cn(
              'flex items-center gap-2 px-4 py-1.5 rounded-lg text-xs font-medium transition-all',
              isInternal
                ? 'bg-amber-500 hover:bg-amber-400 text-black disabled:opacity-40'
                : 'bg-sky-500 hover:bg-sky-400 text-white disabled:opacity-40',
              sending ? 'opacity-60 cursor-not-allowed' : ''
            )}
          >
            <Send className="w-3 h-3" />
            {sending ? 'Sending...' : fileCount > 0 ? `Send + ${fileCount} file${fileCount > 1 ? 's' : ''}` : 'Send Reply'}
          </button>
        </div>
      </div>
    </form>
  );
}
