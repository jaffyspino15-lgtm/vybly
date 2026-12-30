import React from 'react';

/**
 * Custom VYBLY architectural V monogram.
 * High-contrast tapered editorial curve meeting a razor-fine ascending stroke
 * with a whisper of futuristic geometry. Designed for legibility from 16px favicon to hero display.
 */
export function VyblyMark({ className = 'h-7 w-7 text-vybly-ink' }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Primary sculpted ribbon left stroke tapering to a sharp editorial apex */}
      <path
        d="M6.2 8.2C8.4 8.2 9.9 8.7 10.9 10.8L17.9 27.6C18.1 28.1 18.7 28.1 18.9 27.6L19.4 26.2C18.9 24.7 13.7 12.1 12.5 9.6C11.9 8.4 10.7 7.6 8.8 7.4H6.2V8.2Z"
        fill="currentColor"
      />
      {/* Graceful continuous curved counter-stroke on the right */}
      <path
        d="M17.2 27.5C19.9 20.6 22.8 13.8 25.2 9.9C26.1 8.4 27.2 7.8 29.8 7.8"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Subtle futuristic inner arc suggesting draped silk motion */}
      <path
        d="M10.4 8.2C14.8 10.4 18.6 10.8 23.2 9.4"
        stroke="currentColor"
        strokeWidth="1.05"
        strokeLinecap="round"
        strokeOpacity="0.65"
      />
      {/* Delicate hairline horizontal serif terminal on left wing */}
      <path
        d="M6 7.8H11.4"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinecap="round"
      />
      {/* Delicate hairline horizontal serif terminal on right wing */}
      <path
        d="M25.6 7.8H30"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinecap="round"
      />
      {/* Subtle sculptural diagonal offset for depth */}
      <path
        d="M15.4 16.8L18.4 24.2L22.6 13.9"
        stroke="currentColor"
        strokeWidth="0.95"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeOpacity="0.45"
      />
    </svg>
  );
}

/**
 * Full VYBLY lockup: custom V monogram + editorial wordmark.
 */
export function VyblyWordmark({
  className = 'text-vybly-ink',
  markClassName = 'h-7 w-7',
  showTagline = false,
  size = 'md',
}) {
  const wordSize =
    size === 'lg'
      ? 'text-[1.65rem] tracking-[0.28em]'
      : size === 'sm'
        ? 'text-[1rem] tracking-[0.24em]'
        : 'text-[1.22rem] tracking-[0.26em]';

  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <VyblyMark className={markClassName} />
      <span className="flex flex-col leading-none">
        <span className={`font-display font-medium uppercase ${wordSize}`}>VYBLY</span>
        {showTagline && (
          <span className="mt-1 text-[9px] font-normal tracking-[0.2em] uppercase text-vybly-muted">
            Shop the feeling
          </span>
        )}
      </span>
    </span>
  );
}

export default VyblyMark;
