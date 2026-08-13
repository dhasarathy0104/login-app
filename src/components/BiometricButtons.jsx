import { Fingerprint, ScanFace } from 'lucide-react'

export default function BiometricButtons({
  onFingerprint,
  onFaceId,
  enabled = true,
  hint,
  size = 'login',
}) {
  const circleSize = size === 'login' ? 'large' : 'large'

  return (
    <div>
      <div className="biometric-row">
        <div className="biometric-option">
          <button
            type="button"
            className={`biometric-circle ${circleSize}`}
            disabled={!enabled}
            onClick={onFingerprint}
            aria-label="Sign in with fingerprint"
          >
            <Fingerprint size={36} />
          </button>
          <span className="biometric-label">Fingerprint</span>
        </div>

        <span style={{ color: 'var(--color-text-muted)', fontSize: 13 }}>or</span>

        <div className="biometric-option">
          <button
            type="button"
            className="biometric-circle small"
            disabled={!enabled}
            onClick={onFaceId}
            aria-label="Sign in with Face ID"
          >
            <ScanFace size={28} />
          </button>
          <span className="biometric-label">Face ID</span>
        </div>
      </div>
      {!enabled && hint && <p className="biometric-hint">{hint}</p>}
    </div>
  )
}
