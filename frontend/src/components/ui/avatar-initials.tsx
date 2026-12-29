interface AvatarInitialsProps {
  name?: string | null;
  size?: 'sm' | 'md' | 'lg';
  tone?: 'navy' | 'neutral';
}

function getInitials(name?: string | null): string {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

const SIZE_CLASSES = {
  sm: 'w-7 h-7 text-[11px]',
  md: 'w-8 h-8 text-xs',
  lg: 'w-10 h-10 text-sm',
};

const TONE_CLASSES = {
  navy: 'bg-[#EAF1F8] text-[#0F3D6E] border border-[#B8CFE6]',
  neutral: 'bg-[#EFF2F5] text-[#374151] border border-[#DCE1E7]',
};

export function AvatarInitials({
  name,
  size = 'md',
  tone = 'navy',
}: AvatarInitialsProps) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex items-center justify-center rounded-full font-semibold flex-shrink-0 ${SIZE_CLASSES[size]} ${TONE_CLASSES[tone]}`}
    >
      {getInitials(name)}
    </span>
  );
}

