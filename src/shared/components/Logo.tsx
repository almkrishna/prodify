type LogoProps = {
  size?: number
  withText?: boolean
  className?: string
}

export function Logo({ size = 28, withText = true, className }: LogoProps) {
  return (
    <span className={`brand ${className ?? ''}`.trim()}>
      <svg
        viewBox="0 0 64 64"
        width={size}
        height={size}
        role="img"
        aria-label="Prodify"
        className="brand-mark"
      >
        <defs>
          <linearGradient id="prodify-logo-gradient" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#06b6d4" />
            <stop offset="100%" stopColor="#f97316" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="14" fill="#000" />
        <path
          fill="url(#prodify-logo-gradient)"
          d="M18 52V12h19c10.5 0 17 5.6 17 14.6S47.5 41.4 37 41.4h-9.6V52H18zm9.4-19.4h9c5.1 0 8.2-2.4 8.2-6.3s-3.1-6.3-8.2-6.3h-9v12.6z"
        />
      </svg>
      {withText ? <span className="brand-text">Prodify</span> : null}
    </span>
  )
}
