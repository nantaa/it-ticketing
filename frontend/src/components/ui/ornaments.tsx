import type { ServiceType } from '@/lib/types';

/**
 * Geometric delta-wing + floating ticket-stub ornament for hero headers.
 * Designed specifically for Delta Group IT / UI-UX / DKV Service Desk.
 */
export function DeltaHeroOrnament({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 280 160"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    >
      {/* Layered Delta contour arcs */}
      <path
        d="M170 -20L290 175H50L170 -20Z"
        stroke="rgba(255,255,255,0.12)"
        strokeWidth="1.5"
      />
      <path
        d="M170 16L258 160H82L170 16Z"
        stroke="rgba(147,197,253,0.22)"
        strokeWidth="1.5"
      />
      <path
        d="M170 48L228 145H112L170 48Z"
        fill="rgba(255,255,255,0.05)"
      />

      {/* Warm amber accent dot */}
      <circle cx="222" cy="42" r="5" fill="#F59E0B" fillOpacity="0.9" />
      <circle cx="222" cy="42" r="12" stroke="#F59E0B" strokeOpacity="0.28" strokeWidth="1.5" />

      {/* Angled floating ticket-stub silhouette */}
      <g transform="rotate(-7 175 96)">
        <rect
          x="130"
          y="58"
          width="112"
          height="68"
          rx="10"
          fill="rgba(255,255,255,0.11)"
          stroke="rgba(255,255,255,0.26)"
          strokeWidth="1.2"
        />
        <line
          x1="158"
          y1="58"
          x2="158"
          y2="126"
          stroke="rgba(255,255,255,0.2)"
          strokeWidth="1"
          strokeDasharray="3 4"
        />
        <rect x="172" y="75" width="54" height="7" rx="3.5" fill="rgba(255,255,255,0.55)" />
        <rect x="172" y="90" width="38" height="6" rx="3" fill="rgba(147,197,253,0.55)" />
        <rect x="172" y="104" width="46" height="6" rx="3" fill="rgba(255,255,255,0.25)" />
        <circle cx="144" cy="92" r="5" fill="#38BDF8" fillOpacity="0.85" />
      </g>

      {/* Small secondary floating check badge */}
      <g transform="translate(96, 86)">
        <circle cx="16" cy="16" r="16" fill="#0F3D6E" stroke="rgba(255,255,255,0.35)" strokeWidth="1.5" />
        <path
          d="M10.5 16.2L14.2 19.9L21.5 12.6"
          stroke="#34D399"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}

/**
 * Custom spot illustration for IT Support, UI/UX, and DKV service cards.
 */
export function ServiceSpotIllustration({ service }: { service: ServiceType }) {
  if (service === 'it') {
    return (
      <svg viewBox="0 0 56 56" fill="none" aria-hidden="true" className="w-12 h-12 flex-shrink-0">
        <rect x="4" y="4" width="48" height="48" rx="14" fill="#EAF1F8" />
        <rect x="13" y="15" width="30" height="20" rx="3" fill="#FFFFFF" stroke="#0F3D6E" strokeWidth="2" />
        <path d="M22 41H34" stroke="#0F3D6E" strokeWidth="2" strokeLinecap="round" />
        <path d="M28 35V41" stroke="#0F3D6E" strokeWidth="2" />
        <path d="M19 25H25L27 21L30 28L32 25H37" stroke="#0284C7" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="42" cy="14" r="4.5" fill="#F59E0B" />
      </svg>
    );
  }

  if (service === 'uiux') {
    return (
      <svg viewBox="0 0 56 56" fill="none" aria-hidden="true" className="w-12 h-12 flex-shrink-0">
        <rect x="4" y="4" width="48" height="48" rx="14" fill="#EEF2FF" />
        <rect x="13" y="14" width="26" height="22" rx="3" fill="#FFFFFF" stroke="#4338CA" strokeWidth="2" />
        <rect x="17" y="19" width="10" height="6" rx="1.5" fill="#C7D2FE" />
        <rect x="17" y="28" width="18" height="3" rx="1.5" fill="#E0E7FF" />
        <rect x="30" y="19" width="5" height="6" rx="1.5" fill="#818CF8" />
        <path
          d="M35 31L44 37L39.5 38.5L37.5 43L35 31Z"
          fill="#0F3D6E"
          stroke="#FFFFFF"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 56 56" fill="none" aria-hidden="true" className="w-12 h-12 flex-shrink-0">
      <rect x="4" y="4" width="48" height="48" rx="14" fill="#FEF3C7" />
      {/* Layered flyer fan */}
      <rect
        x="15"
        y="16"
        width="20"
        height="26"
        rx="3"
        transform="rotate(-9 15 16)"
        fill="#FDE68A"
        stroke="#B45309"
        strokeWidth="1.6"
      />
      <rect x="20" y="14" width="21" height="28" rx="3" fill="#FFFFFF" stroke="#B45309" strokeWidth="2" />
      <rect x="24" y="19" width="13" height="9" rx="1.5" fill="#0F3D6E" />
      <circle cx="33.5" cy="22.5" r="2" fill="#F59E0B" />
      <rect x="24" y="31.5" width="13" height="2.5" rx="1.25" fill="#D97706" />
      <rect x="24" y="36" width="9" height="2.5" rx="1.25" fill="#FCD34D" />
    </svg>
  );
}

/**
 * Friendly empty-state illustration replacing bare circle icons.
 */
export function EmptyDeskIllustration() {
  return (
    <svg viewBox="0 0 120 88" fill="none" aria-hidden="true" className="w-28 h-20 mx-auto">
      <ellipse cx="60" cy="76" rx="44" ry="7" fill="#E2E8F0" />
      <rect x="24" y="20" width="72" height="50" rx="8" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
      <rect x="34" y="31" width="26" height="6" rx="3" fill="#EAF1F8" />
      <rect x="34" y="42" width="52" height="5" rx="2.5" fill="#F1F5F9" />
      <rect x="34" y="52" width="38" height="5" rx="2.5" fill="#F1F5F9" />
      <circle cx="88" cy="24" r="11" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="2" />
      <path d="M84 24L87 27L92.5 21.5" stroke="#B45309" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * Subtle geometric delta-wing background ornament for the Login left canvas.
 */
export function LoginBrandOrnament() {
  return (
    <svg
      viewBox="0 0 420 420"
      fill="none"
      aria-hidden="true"
      className="pointer-events-none select-none absolute -right-16 -bottom-16 w-[420px] h-[420px] opacity-25"
    >
      <path d="M210 24L396 348H24L210 24Z" stroke="rgba(255,255,255,0.45)" strokeWidth="1.2" />
      <path d="M210 78L350 322H70L210 78Z" stroke="rgba(147,197,253,0.6)" strokeWidth="1.2" />
      <path d="M210 132L304 296H116L210 132Z" fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.4)" strokeWidth="1.2" />
      <circle cx="210" cy="24" r="5" fill="#F59E0B" />
      <circle cx="350" cy="322" r="4" fill="#38BDF8" />
    </svg>
  );
}

