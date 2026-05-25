'use client';
import React, { useCallback, useRef, useState } from 'react';
import {
  Upload, X, FileText, FileSpreadsheet, FileImage,
  FilePieChart, File as FileIcon, AlertCircle, CheckCircle2,
  Loader2, Paperclip,
} from 'lucide-react';
import { cn } from '@/lib/utils';

// ── Types ─────────────────────────────────────────────────────────────────────

export interface AttachedFile {
  id: string;              // local UUID (before upload)
  file: File;
  preview?: string;        // object URL for images
  status: 'pending' | 'uploading' | 'success' | 'error';
  error?: string;
  uploadedId?: number;     // server ID after successful upload
}

interface FileUploadProps {
  onChange: (files: AttachedFile[]) => void;
  maxFiles?: number;
  maxSizeMB?: number;
  className?: string;
  label?: string;
  compact?: boolean;
}

// ── Allowed config (must mirror backend AttachmentService) ────────────────────

const ALLOWED_MIME = new Set([
  'image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'text/plain', 'text/csv',
  'application/zip', 'application/x-rar-compressed', 'application/x-7z-compressed',
]);

const ALLOWED_EXTENSIONS_DISPLAY = 'JPG, PNG, GIF, PDF, DOCX, XLSX, PPTX, TXT, CSV, ZIP';

function humanSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1_048_576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1_048_576).toFixed(1)} MB`;
}

function getIcon(mime: string): React.ReactNode {
  if (mime.startsWith('image/'))      return <FileImage className="w-5 h-5 text-sky-400" />;
  if (mime === 'application/pdf')     return <FilePieChart className="w-5 h-5 text-red-400" />;
  if (mime.includes('sheet') || mime.includes('excel') || mime === 'text/csv')
                                      return <FileSpreadsheet className="w-5 h-5 text-emerald-400" />;
  if (mime.includes('word'))          return <FileText className="w-5 h-5 text-blue-400" />;
  return                                     <FileIcon className="w-5 h-5 text-slate-400" />;
}

function randomId() {
  return Math.random().toString(36).slice(2);
}

// ── Component ─────────────────────────────────────────────────────────────────

export function FileUpload({
  onChange,
  maxFiles = 5,
  maxSizeMB = 10,
  className,
  label = 'Attach files',
  compact = false,
}: FileUploadProps) {
  const [files, setFiles]       = useState<AttachedFile[]>([]);
  const [dragging, setDragging] = useState(false);
  const [lightbox, setLightbox] = useState<string | null>(null);
  const inputRef                = useRef<HTMLInputElement>(null);
  const maxBytes                = maxSizeMB * 1024 * 1024;

  // ── Validate & add files ──────────────────────────────────────────────────

  const addFiles = useCallback((incoming: FileList | null) => {
    if (!incoming) return;

    setFiles((prev) => {
      const next = [...prev];
      const remaining = maxFiles - next.length;

      Array.from(incoming).slice(0, remaining).forEach((file) => {
        // Check duplicate
        if (next.some((f) => f.file.name === file.name && f.file.size === file.size)) return;

        // Validate size
        if (file.size > maxBytes) {
          next.push({
            id: randomId(),
            file,
            status: 'error',
            error: `Exceeds ${maxSizeMB} MB limit (${humanSize(file.size)})`,
          });
          return;
        }

        // Validate MIME (client-side, double-checked server-side)
        if (!ALLOWED_MIME.has(file.type)) {
          next.push({
            id: randomId(),
            file,
            status: 'error',
            error: `File type "${file.type || 'unknown'}" is not allowed`,
          });
          return;
        }

        // Image preview
        const preview = file.type.startsWith('image/')
          ? URL.createObjectURL(file)
          : undefined;

        next.push({ id: randomId(), file, preview, status: 'pending' });
      });

      onChange(next);
      return next;
    });
  }, [maxFiles, maxBytes, maxSizeMB, onChange]);

  // ── Remove a file ─────────────────────────────────────────────────────────

  const remove = (id: string) => {
    setFiles((prev) => {
      const next = prev.filter((f) => {
        if (f.id === id) {
          if (f.preview) URL.revokeObjectURL(f.preview); // free memory
          return false;
        }
        return true;
      });
      onChange(next);
      return next;
    });
  };

  // ── Drag & drop handlers ──────────────────────────────────────────────────

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    addFiles(e.dataTransfer.files);
  };

  const onDragOver = (e: React.DragEvent) => { e.preventDefault(); setDragging(true); };
  const onDragLeave = () => setDragging(false);

  const canAddMore = files.length < maxFiles;

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className={cn('space-y-3', className)}>
      {/* Drop zone (only show if more files can be added) */}
      {canAddMore && (
        <div
          id="file-drop-zone"
          onDrop={onDrop}
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onClick={() => inputRef.current?.click()}
          className={cn(
            'relative flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed cursor-pointer transition-all select-none',
            compact ? 'py-4 px-4' : 'py-8 px-6',
            dragging
              ? 'border-sky-400 bg-sky-500/10 scale-[1.01]'
              : 'border-white/10 hover:border-white/20 hover:bg-white/[0.02]'
          )}
        >
          <div className={cn(
            'w-10 h-10 rounded-xl flex items-center justify-center transition-colors',
            dragging ? 'bg-sky-500/20' : 'bg-white/[0.05]'
          )}>
            {dragging
              ? <Upload className="w-5 h-5 text-sky-400 animate-bounce" />
              : <Paperclip className="w-5 h-5 text-slate-500" />
            }
          </div>

          {!compact && (
            <>
              <div className="text-center">
                <p className="text-sm font-medium text-slate-300">
                  {dragging ? 'Drop files here' : 'Drag & drop or click to attach'}
                </p>
                <p className="text-xs text-slate-600 mt-0.5">
                  {ALLOWED_EXTENSIONS_DISPLAY}
                </p>
              </div>
              <p className="text-[10px] text-slate-700">
                Max {maxSizeMB} MB per file · Up to {maxFiles} files
              </p>
            </>
          )}

          {compact && (
            <span className="text-xs text-slate-500">{label}</span>
          )}

          {/* Hidden file input */}
          <input
            ref={inputRef}
            id="file-upload-input"
            type="file"
            multiple
            className="hidden"
            accept={Array.from(ALLOWED_MIME).join(',')}
            onChange={(e) => addFiles(e.target.files)}
            onClick={(e) => { (e.target as HTMLInputElement).value = ''; }} // allow re-selecting same file
          />
        </div>
      )}

      {/* File list */}
      {files.length > 0 && (
        <div className="space-y-2">
          {files.map((af) => (
            <div
              key={af.id}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-xl border transition-colors',
                af.status === 'error'
                  ? 'bg-red-500/5 border-red-500/20'
                  : af.status === 'success'
                    ? 'bg-emerald-500/5 border-emerald-500/20'
                    : 'bg-white/[0.03] border-white/[0.07]'
              )}
            >
              {/* Thumbnail / icon */}
              <div
                className="w-10 h-10 rounded-lg overflow-hidden flex-shrink-0 bg-white/5 flex items-center justify-center cursor-pointer"
                onClick={() => af.preview && setLightbox(af.preview)}
              >
                {af.preview ? (
                  <img
                    src={af.preview}
                    alt={af.file.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  getIcon(af.file.type)
                )}
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <p className="text-sm text-slate-200 truncate font-medium">{af.file.name}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-[10px] text-slate-500">{humanSize(af.file.size)}</span>
                  {af.status === 'error' && (
                    <span className="text-[10px] text-red-400 flex items-center gap-0.5">
                      <AlertCircle className="w-2.5 h-2.5" />
                      {af.error}
                    </span>
                  )}
                  {af.status === 'uploading' && (
                    <span className="text-[10px] text-sky-400 flex items-center gap-0.5">
                      <Loader2 className="w-2.5 h-2.5 animate-spin" />
                      Uploading...
                    </span>
                  )}
                  {af.status === 'success' && (
                    <span className="text-[10px] text-emerald-400 flex items-center gap-0.5">
                      <CheckCircle2 className="w-2.5 h-2.5" />
                      Uploaded
                    </span>
                  )}
                </div>
              </div>

              {/* Remove */}
              <button
                type="button"
                id={`remove-file-${af.id}`}
                onClick={() => remove(af.id)}
                disabled={af.status === 'uploading'}
                className="p-1 rounded-lg text-slate-600 hover:text-red-400 hover:bg-red-400/10 transition-colors disabled:opacity-30"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}

          {!canAddMore && (
            <p className="text-[10px] text-slate-600 text-center py-1">
              Maximum {maxFiles} files reached
            </p>
          )}
        </div>
      )}

      {/* Lightbox for image preview */}
      {lightbox && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightbox(null)}
        >
          <div className="relative max-w-4xl max-h-[90vh]" onClick={(e) => e.stopPropagation()}>
            <img
              src={lightbox}
              alt="Preview"
              className="max-w-full max-h-[85vh] rounded-xl shadow-2xl object-contain"
            />
            <button
              onClick={() => setLightbox(null)}
              className="absolute -top-3 -right-3 w-8 h-8 rounded-full bg-black border border-white/20 flex items-center justify-center text-white hover:bg-white/10 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
