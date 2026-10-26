interface BrandLogoProps {
  compactOnMobile?: boolean
  className?: string
  decorative?: boolean
}

/** Keep the small-screen symbol and full wordmark tied to the same brand asset. */
export default function BrandLogo({
  compactOnMobile = false,
  className = '',
  decorative = false,
}: BrandLogoProps) {
  return (
    <picture className={`block shrink-0 ${className}`}>
      {compactOnMobile && (
        <source media="(max-width: 767px)" srcSet="/brand/pdfly-mark.svg" />
      )}
      <img
        src="/brand/pdfly-logo.svg"
        alt={decorative ? '' : 'PDFly'}
        width={219}
        height={68}
        className="block h-full w-full object-contain"
        decoding="async"
      />
    </picture>
  )
}
