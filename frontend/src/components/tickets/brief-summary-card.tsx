'use client';

import { useState } from 'react';
import {
  Award,
  CalendarDays,
  Check,
  Copy,
  ExternalLink,
  FileImage,
  FileText,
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

interface BriefAnswersShape {
  training?: { certification_body?: string };
  requirements?: {
    photo_background?: string;
    min_2_years?: boolean;
  };
}

interface ParsedBrief {
  title: string;
  training?: string;
  certificationBody?: string;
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
  photoBackground?: string;
  min2Years?: boolean;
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
 * Parses either structured brief answers or legacy numbered summaryText
 * into clean scannable sections with zero raw snake_case keys.
 */
function parseDescriptionToBrief(
  title: string,
  description: string,
  briefAnswers?: BriefAnswersShape | null
): ParsedBrief | null {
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

  const rawDocs = splitList(getLineValue('Dokumen') ?? '');
  const photoBackground = briefAnswers?.requirements?.photo_background;
  const min2Years = briefAnswers?.requirements?.min_2_years;
  const documents = rawDocs.map((d) => {
    if (d === 'photo' && photoBackground) return `Pasfoto (Background ${photoBackground})`;
    if (d === 'work_letter' && min2Years) return 'Surat keterangan kerja (Minimal 2 tahun)';
    return humanizeDocument(d);
  });

  return {
    title,
    training: getLineValue('Jenis'),
    certificationBody:
      getLineValue('Sertifikasi') ?? briefAnswers?.training?.certification_body,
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
    photoBackground,
    min2Years,
    documents,
    equipment: splitList(getLineValue('Perlengkapan') ?? '').map(humanizeEquipment),
    facilities: splitList(getLineValue('Fasilitas') ?? ''),
    certificates: splitList(getLineValue('Sertifikat') ?? ''),
    cp: getLineValue('CP di flyer'),
    extraInfo: getLineValue('Info tambahan'),
  };
}

function buildCopywritingBlock(b: ParsedBrief): string {
  const lines: string[] = [];
  const certBodyLine =
    b.certificationBody === 'KEMNAKER'
      ? 'KEMNAKER RI'
      : b.certificationBody || '';

  lines.push('Pelatihan & Sertifikasi');
  if (certBodyLine) lines.push(certBodyLine);
  lines.push((b.training || b.title).toUpperCase());
  lines.push('');

  if (b.onlineDates.length > 0 && b.offlineDates.length > 0) {
    lines.push(`Online : ${b.onlineDates.map(formatShortDateId).join(', ')} (${b.onlineDates.length} Hari)`);
    lines.push(`Offline : ${b.offlineDates.map(formatShortDateId).join(', ')} (${b.offlineDates.length} Hari)`);
  } else if (b.singleDates.length > 0) {
    lines.push(`${b.singleDates.map(formatShortDateId).join(', ')} (${b.singleDates.length} Hari)`);
  }
  lines.push(`Waktu Pelatihan : ${b.jp ?? '-'} JP (${b.days ?? '-'} Hari)`);
  if (b.method) lines.push(`Metode : ${b.method}`);
  if (b.location && b.method !== 'Online') lines.push(`Lokasi : ${b.location}`);
  lines.push('');

  // Persyaratan Peserta : (exact Delta Indonesia flyer wording)
  lines.push('Persyaratan Peserta :');
  if (b.diploma) {
    const excl = b.exclusions && b.exclusions !== '-' ? ` (Kecuali ${b.exclusions})` : '';
    lines.push(`• Scan Dokumen Asli Ijazah minimal ${b.diploma}${excl} (PDF)`);
  }

  const lowerDocs = b.documents.map((d) => d.toLowerCase());
  if (lowerDocs.some((d) => d.includes('ktp'))) {
    lines.push('• Scan Dokumen Asli KTP (PDF)');
  }
  if (lowerDocs.some((d) => d.includes('pasfoto') || d.includes('photo'))) {
    const bg = b.photoBackground || 'Merah';
    lines.push(`• Pasfoto Background ${bg} (JPG)`);
  }
  if (lowerDocs.some((d) => d.includes('keterangan kerja') || d.includes('work_letter'))) {
    const exp = b.min2Years ? ' minimal 2 tahun' : '';
    lines.push(`• Scan Dokumen Asli Surat Keterangan Kerja${exp} dengan Stempel dan Kop Perusahaan (PDF)`);
  }
  if (lowerDocs.some((d) => d.includes('pernyataan') || d.includes('statement'))) {
    lines.push(
      '• Scan Dokumen Asli Surat Pernyataan Kesediaan Peserta Mengikuti Pembinaan sesuai Peraturan dan Sanksi dengan Tanda Tangan diatas Materai (PDF)'
    );
  }
  if (lowerDocs.some((d) => d.includes('curriculum') || d.includes('cv'))) {
    lines.push('• Curriculum Vitae (PDF)');
  }
  if (lowerDocs.some((d) => d.includes('sehat') || d.includes('health'))) {
    lines.push('• Scan Dokumen Asli Surat Keterangan Sehat (PDF)');
  }

  const lowerEq = b.equipment.map((e) => e.toLowerCase());
  const hasShoes = lowerEq.some((e) => e.includes('shoes'));
  const hasHelmet = lowerEq.some((e) => e.includes('helmet'));
  if (hasShoes && hasHelmet) {
    lines.push('• Safety Shoes dan Safety Helmet untuk Praktik');
  } else if (hasShoes) {
    lines.push('• Safety Shoes untuk Praktik');
  } else if (hasHelmet) {
    lines.push('• Safety Helmet untuk Praktik');
  }

  const hasPhone = lowerEq.some((e) => e.includes('handphone') || e.includes('phone'));
  const hasLaptop = lowerEq.some((e) => e.includes('laptop'));
  if (hasPhone || hasLaptop) {
    lines.push('• Menyediakan sendiri :');
    if (hasPhone && hasLaptop) {
      lines.push('  a. Handphone android untuk absensi');
      lines.push('  b. Komputer (Laptop/PC)');
    } else if (hasPhone) {
      lines.push('  a. Handphone android untuk absensi');
    } else {
      lines.push('  a. Komputer (Laptop/PC)');
    }
  }
  lines.push('');

  // Fasilitas Pelatihan :
  if (b.facilities.length > 0) {
    lines.push('Fasilitas Pelatihan :');
    for (const f of b.facilities) {
      if (f.toLowerCase().includes('pin ahli k3')) {
        lines.push('• Pin Ahli K3 Umum (bagi peserta yang lulus)');
      } else {
        lines.push(`• ${f}`);
      }
    }
    lines.push('');
  }

  // Sertifikat blocks (matching flyer pill order)
  const lowerCerts = b.certificates.map((c) => c.toLowerCase());
  const officialParts: string[] = [];
  if (lowerCerts.some((c) => c === 'sertifikat')) officialParts.push('Sertifikat');
  if (lowerCerts.some((c) => c === 'skp')) officialParts.push('SKP');
  if (lowerCerts.some((c) => c === 'lisensi')) officialParts.push('Lisensi');
  if (officialParts.length > 0) {
    const joined =
      officialParts.length > 1
        ? `${officialParts.slice(0, -1).join(', ')} & ${officialParts[officialParts.length - 1]}`
        : officialParts[0];
    lines.push(joined);
    if (certBodyLine) lines.push(certBodyLine);
    lines.push('');
  }
  if (lowerCerts.some((c) => c.includes('e-sertifikat'))) {
    lines.push('E-Sertifikat');
    lines.push('Delta Indonesia');
    lines.push('');
  }

  lines.push(b.cp && b.cp !== 'Dikosongkan' ? `CP : ${b.cp}` : 'CP :');

  return lines.join('\n').trim();
}

export function BriefSummaryCard({
  title,
  description,
  attachments = [],
  briefAnswers = null,
}: {
  title: string;
  description: string;
  attachments?: BriefAttachment[];
  briefAnswers?: BriefAnswersShape | null;
}) {
  const [copiedCopy, setCopiedCopy] = useState(false);
  const [showCopywriting, setShowCopywriting] = useState(false);
  const parsed = parseDescriptionToBrief(title, description, briefAnswers);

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

  const copywritingText = buildCopywritingBlock(parsed);

  const handleCopyCopywriting = async () => {
    try {
      await navigator.clipboard.writeText(copywritingText);
      setCopiedCopy(true);
      setTimeout(() => setCopiedCopy(false), 2000);
    } catch {
      /* ignore clipboard error */
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Action Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E2E8F0]">
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#0F3D6E]">
          <GraduationCap className="w-4 h-4" />
          <span>Ringkasan Brief Flyer K3</span>
          {parsed.certificationBody && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#0F3D6E] text-white text-[10px] font-bold">
              <Award className="w-3 h-3" />
              {parsed.certificationBody}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={handleCopyCopywriting}
          className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md bg-[#EAF1F8] hover:bg-[#DCE9F5] text-xs font-semibold text-[#0F3D6E] transition-colors"
        >
          {copiedCopy ? <Check className="w-3.5 h-3.5 text-[#047857]" /> : <Copy className="w-3.5 h-3.5" />}
          {copiedCopy ? 'Tersalin!' : 'Salin copywriting'}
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

      {/* Requirements (humanized labels + photo background + min_2_years) */}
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

      {/* Ready-to-paste Copywriting Preview */}
      <div className="pt-3 border-t border-[#EFF2F5]">
        <button
          type="button"
          onClick={() => setShowCopywriting((v) => !v)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F3D6E] hover:underline"
        >
          <FileText className="w-3.5 h-3.5" />
          {showCopywriting ? 'Sembunyikan teks copywriting' : 'Lihat copywriting siap tempel (Canva / Figma)'}
        </button>
        {showCopywriting && (
          <pre className="mt-2.5 p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] text-xs text-[#1E293B] whitespace-pre-wrap font-sans leading-relaxed">
            {copywritingText}
          </pre>
        )}
      </div>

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
