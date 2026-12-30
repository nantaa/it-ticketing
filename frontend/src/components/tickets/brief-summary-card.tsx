'use client';

import { useState } from 'react';
import {
  CalendarDays,
  Check,
  Copy,
  ExternalLink,
  FileImage,
  GraduationCap,
  MapPin,
  Phone,
  Sparkles,
} from 'lucide-react';
import {
  formatShortDateId,
  humanizeDocument,
  humanizeEquipment,
} from '@/lib/brief-labels';

interface BriefAttachment {
  id: number;
  fieldKey?: string;
  field_key?: string;
  originalName?: string;
  original_name?: string;
  blobUrl?: string;
  blob_url?: string;
}

interface ParsedBrief {
  title: string;
  training?: string;
  jp?: string;
  days?: string;
  dueDate?: string;
  hasClientLogo?: string;
  method?: string;
  onlineDates: string[];
  offlineDates: string[];
  singleDates: string[];
  location?: string;
  diploma?: string;
  exclusions?: string;
  documents: string[];
  equipment: string[];
  facilities: string[];
  certificates: string[];
  cp?: string;
  extraInfo?: string;
}

function splitList(raw: string): string[] {
  const cleaned = raw.trim();
  if (!cleaned || cleaned === '-') return [];
  return cleaned
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * Parses either structured brief answers or the legacy numbered summaryText
 * into clean scannable sections with zero raw snake_case keys.
 */
function parseDescriptionToBrief(title: string, description: string): ParsedBrief | null {
  if (!description.includes('3. Pelatihan') && !description.includes('4. Metode')) {
    return null;
  }

  const getLineValue = (prefix: string): string | undefined => {
    const regex = new RegExp(`^-\\s*${prefix}:\\s*(.+)$`, 'mi');
    const match = description.match(regex);
    return match?.[1]?.trim();
  };

  const onlineMatch = description.match(/Online:\s*([^|\n]+)/i);
  const offlineMatch = description.match(/Offline:\s*([^\n]+)/i);
  const singleDatesMatch = getLineValue('Tanggal');

  return {
    title,
    training: getLineValue('Jenis'),
    jp: getLineValue('JP'),
    days: getLineValue('Jumlah hari'),
    dueDate: getLineValue('Flyer dibutuhkan tanggal'),
    hasClientLogo: getLineValue('Tambahkan logo klien'),
    method: getLineValue('Metode'),
    onlineDates: onlineMatch ? splitList(onlineMatch[1]) : [],
    offlineDates: offlineMatch ? splitList(offlineMatch[1]) : [],
    singleDates: singleDatesMatch ? splitList(singleDatesMatch) : [],
    location: getLineValue('Lokasi'),
    diploma: getLineValue('Ijazah minimal'),
    exclusions: getLineValue('Kecuali'),
    documents: splitList(getLineValue('Dokumen') ?? '').map(humanizeDocument),
    equipment: splitList(getLineValue('Perlengkapan') ?? '').map(humanizeEquipment),
    facilities: splitList(getLineValue('Fasilitas') ?? ''),
    certificates: splitList(getLineValue('Sertifikat') ?? ''),
    cp: getLineValue('CP di flyer'),
    extraInfo: getLineValue('Info tambahan'),
  };
}

function buildCopyText(b: ParsedBrief): string {
  const lines = [
    `BRIEF FLYER: ${b.training || b.title}`,
    b.jp || b.days ? `Durasi: ${b.jp ?? '-'} JP (${b.days ?? '-'} hari)` : '',
    b.dueDate && b.dueDate !== '-' ? `Target selesai: ${formatShortDateId(b.dueDate)}` : '',
    b.method ? `Metode: ${b.method}` : '',
    b.onlineDates.length > 0 ? `Jadwal Online: ${b.onlineDates.map(formatShortDateId).join(', ')}` : '',
    b.offlineDates.length > 0 ? `Jadwal Offline: ${b.offlineDates.map(formatShortDateId).join(', ')}` : '',
    b.singleDates.length > 0 ? `Jadwal: ${b.singleDates.map(formatShortDateId).join(', ')}` : '',
    b.location ? `Lokasi: ${b.location}` : '',
    b.hasClientLogo ? `Logo klien: ${b.hasClientLogo}` : '',
    b.diploma ? `Ijazah min.: ${b.diploma}` : '',
    b.documents.length > 0 ? `Dokumen: ${b.documents.join(', ')}` : '',
    b.equipment.length > 0 ? `Perlengkapan: ${b.equipment.join(', ')}` : '',
    b.facilities.length > 0 ? `Fasilitas: ${b.facilities.join(', ')}` : '',
    b.certificates.length > 0 ? `Sertifikat: ${b.certificates.join(', ')}` : '',
    b.cp ? `CP di flyer: ${b.cp}` : '',
    b.extraInfo && b.extraInfo !== '-' ? `Catatan: ${b.extraInfo}` : '',
  ];
  return lines.filter(Boolean).join('\n');
}

export function BriefSummaryCard({
  title,
  description,
  attachments = [],
}: {
  title: string;
  description: string;
  attachments?: BriefAttachment[];
}) {
  const [copied, setCopied] = useState(false);
  const parsed = parseDescriptionToBrief(title, description);

  if (!parsed) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-[#374151] whitespace-pre-wrap leading-relaxed">
          {description}
        </p>
        <AttachmentStrip attachments={attachments} />
      </div>
    );
  }

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(buildCopyText(parsed));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore clipboard error */
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Action Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E2E8F0]">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#0F3D6E]">
          <GraduationCap className="w-4 h-4" />
          <span>Ringkasan Brief Flyer K3</span>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md bg-[#EAF1F8] hover:bg-[#DCE9F5] text-xs font-semibold text-[#0F3D6E] transition-colors"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-[#047857]" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? 'Tersalin!' : 'Salin ringkasan'}
        </button>
      </div>

      {/* Key Specs Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div className="rounded-lg bg-[#F8FAFC] p-3">
          <span className="text-[#6B7280] block">Metode</span>
          <span className="font-bold text-[#111827] mt-0.5 block">{parsed.method || '-'}</span>
        </div>
        <div className="rounded-lg bg-[#F8FAFC] p-3">
          <span className="text-[#6B7280] block">Durasi</span>
          <span className="font-bold text-[#111827] mt-0.5 block tabular">
            {parsed.jp ?? '-'} JP · {parsed.days ?? '-'} hari
          </span>
        </div>
        <div className="rounded-lg bg-[#F8FAFC] p-3">
          <span className="text-[#6B7280] block">Target flyer</span>
          <span className="font-bold text-[#0F3D6E] mt-0.5 block tabular">
            {formatShortDateId(parsed.dueDate)}
          </span>
        </div>
        <div className="rounded-lg bg-[#F8FAFC] p-3">
          <span className="text-[#6B7280] block">Logo klien</span>
          <span className="font-bold text-[#111827] mt-0.5 block">
            {parsed.hasClientLogo || 'Tidak'}
          </span>
        </div>
      </div>

      {/* Schedule Pills */}
      {(parsed.onlineDates.length > 0 || parsed.offlineDates.length > 0 || parsed.singleDates.length > 0) && (
        <div className="space-y-2.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#111827]">
            <CalendarDays className="w-3.5 h-3.5 text-[#0F3D6E]" />
            <span>Jadwal pelatihan</span>
          </div>

          {parsed.onlineDates.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold text-[#0F3D6E] mr-1">Online:</span>
              {parsed.onlineDates.map((d) => (
                <span key={`on-${d}`} className="px-2 py-0.5 rounded bg-[#EAF1F8] text-[#0F3D6E] text-xs font-medium tabular">
                  {formatShortDateId(d)}
                </span>
              ))}
            </div>
          )}

          {parsed.offlineDates.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold text-[#B45309] mr-1">Offline:</span>
              {parsed.offlineDates.map((d) => (
                <span key={`off-${d}`} className="px-2 py-0.5 rounded bg-[#FEF3C7] text-[#92400E] text-xs font-medium tabular">
                  {formatShortDateId(d)}
                </span>
              ))}
            </div>
          )}

          {parsed.singleDates.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {parsed.singleDates.map((d) => (
                <span key={`sg-${d}`} className="px-2 py-0.5 rounded bg-[#EAF1F8] text-[#0F3D6E] text-xs font-medium tabular">
                  {formatShortDateId(d)}
                </span>
              ))}
            </div>
          )}

          {parsed.location && (
            <p className="text-xs text-[#4B5563] flex items-center gap-1.5 pt-0.5">
              <MapPin className="w-3.5 h-3.5 text-[#6B7280]" />
              <span>{parsed.location}</span>
            </p>
          )}
        </div>
      )}

      {/* Requirements (humanized labels) */}
      <div className="space-y-2.5 pt-3 border-t border-[#EFF2F5]">
        <h3 className="text-xs font-semibold text-[#111827]">
          Teks persyaratan pada flyer
        </h3>
        <div className="grid sm:grid-cols-2 gap-3 text-xs">
          <div>
            <span className="text-[#6B7280] block mb-1">Ijazah minimal</span>
            <p className="font-medium text-[#111827]">
              {parsed.diploma || '-'}
              {parsed.exclusions && parsed.exclusions !== '-' && (
                <span className="text-[#6B7280] font-normal"> (kecuali {parsed.exclusions})</span>
              )}
            </p>
          </div>
          <div>
            <span className="text-[#6B7280] block mb-1">Kontak (CP) di flyer</span>
            <p className="font-medium text-[#111827] flex items-center gap-1.5">
              <Phone className="w-3 h-3 text-[#6B7280]" />
              {parsed.cp || 'Dikosongkan'}
            </p>
          </div>
        </div>

        {parsed.documents.length > 0 && (
          <div>
            <span className="text-[11px] text-[#6B7280] block mb-1.5">Dokumen peserta</span>
            <div className="flex flex-wrap gap-1.5">
              {parsed.documents.map((doc) => (
                <span key={doc} className="px-2 py-0.5 rounded-full bg-[#F1F5F9] text-[#334155] text-xs font-medium">
                  {doc}
                </span>
              ))}
            </div>
          </div>
        )}

        {parsed.equipment.length > 0 && (
          <div>
            <span className="text-[11px] text-[#6B7280] block mb-1.5">Perlengkapan</span>
            <div className="flex flex-wrap gap-1.5">
              {parsed.equipment.map((eq) => (
                <span key={eq} className="px-2 py-0.5 rounded-full bg-[#F1F5F9] text-[#334155] text-xs font-medium">
                  {eq}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Facilities & Certificates */}
      {(parsed.facilities.length > 0 || parsed.certificates.length > 0) && (
        <div className="space-y-2.5 pt-3 border-t border-[#EFF2F5]">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#111827]">
            <Sparkles className="w-3.5 h-3.5 text-[#D97706]" />
            <span>Fasilitas &amp; sertifikat</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {parsed.facilities.map((f) => (
              <span key={f} className="px-2 py-0.5 rounded-full bg-[#ECFDF5] text-[#047857] text-xs font-medium">
                {f}
              </span>
            ))}
            {parsed.certificates.map((c) => (
              <span key={c} className="px-2 py-0.5 rounded-full bg-[#EEF2FF] text-[#4338CA] text-xs font-medium">
                {c}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Extra Notes */}
      {parsed.extraInfo && parsed.extraInfo !== '-' && (
        <div className="rounded-lg bg-[#FEF3C7]/60 border border-[#F59E0B]/30 px-3.5 py-2.5 text-xs text-[#92400E]">
          <strong className="font-semibold">Catatan tambahan:</strong> {parsed.extraInfo}
        </div>
      )}

      <AttachmentStrip attachments={attachments} />
    </div>
  );
}

function AttachmentStrip({ attachments }: { attachments: BriefAttachment[] }) {
  if (!attachments || attachments.length === 0) return null;
  return (
    <div className="pt-3 border-t border-[#EFF2F5] space-y-2">
      <h3 className="text-xs font-semibold text-[#111827] flex items-center gap-1.5">
        <FileImage className="w-3.5 h-3.5 text-[#0F3D6E]" />
        Lampiran ({attachments.length})
      </h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {attachments.map((att) => {
          const url = att.blobUrl ?? att.blob_url ?? '#';
          const name = att.originalName ?? att.original_name ?? 'lampiran';
          const key = att.fieldKey ?? att.field_key ?? 'file';
          return (
            <a
              key={att.id}
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#F8FAFC] hover:bg-[#EAF1F8] border border-[#E2E8F0] text-xs transition-colors"
            >
              <div className="min-w-0">
                <p className="font-semibold text-[#0F3D6E] truncate">{name}</p>
                <p className="text-[11px] text-[#6B7280] capitalize">{key.replace(/_/g, ' ')}</p>
              </div>
              <ExternalLink className="w-3.5 h-3.5 text-[#0F3D6E] flex-shrink-0" />
            </a>
          );
        })}
      </div>
    </div>
  );
}

