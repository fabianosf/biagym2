/** Reuse the official MA artwork; crop its white margin with CSS. */
export function BrandLogo({ className = '', compact = false }: { className?: string; compact?: boolean }) {
  return (
    <span className={`ma-brand ${className}`} role="img" aria-label="Mãe Atleta">
      <span className="ma-monogram" aria-hidden="true" />
      {!compact && <span aria-hidden="true">Mãe Atleta</span>}
    </span>
  )
}
