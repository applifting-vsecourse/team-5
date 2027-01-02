export function BrandMark({
  size = 28,
  darkSurface = false,
}: {
  size?: number;
  darkSurface?: boolean;
}) {
  return (
    <span className="tl-brand-mark">
      <svg
        width={size}
        height={size}
        viewBox="0 0 512 512"
        aria-hidden="true"
        style={{ borderRadius: Math.round(size * 0.26), flexShrink: 0 }}
      >
        <rect
          width="512"
          height="512"
          fill={darkSurface ? '#227259' : '#1b5e4a'}
        />
        <path d="M152 168h208v52h-78v156h-52V220h-78z" fill="#ffffff" />
        <circle cx="356" cy="356" r="26" fill="#ffffff" />
      </svg>
      <span
        className="tl-brand-name"
        style={{ color: darkSurface ? '#ffffff' : 'var(--tl-ink)' }}
      >
        TrainLoop
      </span>
    </span>
  );
}
