import { Mail } from 'lucide-react'

export default function EmailField({ value, onChange, error, placeholder = 'you@example.com', label = 'Email' }) {
  return (
    <div className="field-group">
      <label className="field-label" htmlFor="email">
        {label}
      </label>
      <div className="input-group">
        <Mail className="leading-icon" size={18} />
        <input
          id="email"
          type="email"
          autoComplete="email"
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      </div>
      {error && <p className="field-error">{error}</p>}
    </div>
  )
}
