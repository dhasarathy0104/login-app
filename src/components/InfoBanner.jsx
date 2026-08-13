import { CheckCircle2, AlertCircle } from 'lucide-react'

export default function InfoBanner({ variant = 'success', title, subtitle }) {
  const Icon = variant === 'success' ? CheckCircle2 : AlertCircle

  return (
    <div className={`info-banner ${variant}`}>
      <Icon size={18} />
      <div>
        <span className="info-banner-title">{title}</span>
        {subtitle && <span className="info-banner-subtitle">{subtitle}</span>}
      </div>
    </div>
  )
}
