interface DeltaLogoProps {
  compact?: boolean;
  inverted?: boolean;
}

export function DeltaLogo({ compact = false, inverted = false }: DeltaLogoProps) {
  const accent = inverted ? '#FFFFFF' : '#0F3D6E';
  const secondary = inverted ? '#93C5FD' : '#3B82F6';
  const textColor = inverted ? 'text-white' : 'text-[#0F3D6E]';
  const subColor = inverted ? 'text-[#E2E8F0]' : 'text-[#4B5563]';

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        width="28"
        height="28"
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="flex-shrink-0"
      >
        <rect
          width="28"
          height="28"
          rx="7"
          fill={inverted ? 'rgba(255,255,255,0.14)' : '#EAF1F8'}
        />
        <path
          d="M14 6L22 20.5H6L14 6Z"
          stroke={accent}
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
        <path
          d="M10.2 16.8H17.8"
          stroke={secondary}
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
      {!compact && (
        <span className="flex flex-col leading-none">
          <span className={`text-[15px] font-bold tracking-tight ${textColor}`}>
            Delta Ticketing
          </span>
          <span className={`text-[11px] font-medium mt-0.5 ${subColor}`}>
            IT · UI/UX · DKV
          </span>
        </span>
      )}
    </span>
  );
}

