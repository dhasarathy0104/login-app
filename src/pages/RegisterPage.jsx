import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ShieldCheck, ArrowRight } from 'lucide-react'
import { supabase } from '../supabaseClient'
import EmailField from '../components/EmailField'
import PasswordField from '../components/PasswordField'
import InfoBanner from '../components/InfoBanner'
import {
  isWebAuthnSupported,
  isPlatformAuthenticatorAvailable,
  registerBiometricCredential,
  setBiometricMarker,
} from '../lib/webauthn'
import '../styles/auth.css'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function RegisterPage() {
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState('')

  const [step, setStep] = useState('form') // form | biometric | check-email
  const [pendingUser, setPendingUser] = useState(null)
  const [biometricSupported, setBiometricSupported] = useState(false)
  const [biometricOn, setBiometricOn] = useState(true)
  const [biometricBusy, setBiometricBusy] = useState(false)
  const [biometricError, setBiometricError] = useState('')

  useEffect(() => {
    let cancelled = false
    async function check() {
      const supported = isWebAuthnSupported() && (await isPlatformAuthenticatorAvailable())
      if (!cancelled) setBiometricSupported(supported)
    }
    check()
    return () => {
      cancelled = true
    }
  }, [])

  function validate() {
    const next = {}
    if (!EMAIL_RE.test(email)) next.email = 'Enter a valid email address.'
    if (password.length < 8) next.password = 'Password must be at least 8 characters.'
    if (confirmPassword !== password) next.confirmPassword = 'Passwords do not match.'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setFormError('')
    if (!validate()) return

    setSubmitting(true)
    const { data, error } = await supabase.auth.signUp({ email, password })
    setSubmitting(false)

    if (error) {
      setFormError(error.message)
      return
    }

    if (!data.session) {
      setStep('check-email')
      return
    }

    setPendingUser(data.user)
    setStep('biometric')
  }

  async function handleEnableBiometric() {
    if (!pendingUser) return
    setBiometricBusy(true)
    setBiometricError('')

    try {
      const { credentialId } = await registerBiometricCredential({
        userId: pendingUser.id,
        email: pendingUser.email,
      })
      await supabase.auth.updateUser({ data: { biometric_enabled: true } })
      setBiometricMarker(pendingUser.id, pendingUser.email, credentialId)
      navigate('/login')
    } catch (err) {
      setBiometricError(
        err?.name === 'NotAllowedError'
          ? 'Biometric setup was cancelled.'
          : 'Could not set up biometric login on this device.'
      )
    } finally {
      setBiometricBusy(false)
    }
  }

  function handleSkip() {
    navigate('/login')
  }

  return (
    <div className="page">
      <div className="auth-card">
        <div className="brand">
          <div className="brand-badge">
            <ShieldCheck size={22} />
          </div>
          <p className="brand-name">AuthSecure</p>
          <p className="brand-tagline">Secure access, simplified.</p>
        </div>

        {step === 'form' && (
          <>
            <div className="auth-heading">
              <h1>Create your account</h1>
              <p>Sign up with your email and a secure password.</p>
            </div>

            <form onSubmit={handleSubmit}>
              {formError && <div className="form-error-banner">{formError}</div>}

              <EmailField value={email} onChange={setEmail} error={errors.email} />
              <PasswordField
                id="password"
                value={password}
                onChange={setPassword}
                error={errors.password}
                placeholder="Create a password"
                autoComplete="new-password"
              />
              <PasswordField
                id="confirmPassword"
                label="Confirm password"
                value={confirmPassword}
                onChange={setConfirmPassword}
                error={errors.confirmPassword}
                placeholder="Re-enter your password"
                autoComplete="new-password"
              />

              <button type="submit" className="btn-primary" disabled={submitting}>
                {submitting ? 'Creating account…' : 'Create account'}
                {!submitting && <ArrowRight size={18} />}
              </button>
            </form>

            <div className="link-center">
              <span style={{ fontSize: 14, color: 'var(--color-text-muted)' }}>
                Already have an account?{' '}
              </span>
              <Link className="link-muted" to="/login">
                Log in
              </Link>
            </div>
          </>
        )}

        {step === 'check-email' && (
          <>
            <div className="auth-heading">
              <h1>Check your email</h1>
              <p>We sent a confirmation link to {email}. Confirm your address, then log in.</p>
            </div>
            <div className="link-center">
              <Link className="link-muted" to="/login">
                Go to login
              </Link>
            </div>
          </>
        )}

        {step === 'biometric' && (
          <>
            <div className="auth-heading">
              <h1>Account created</h1>
              <p>Want faster sign-in next time?</p>
            </div>

            <InfoBanner variant="success" title="Identity verified" subtitle="Your account is ready to go." />

            {biometricSupported ? (
              <>
                <label className="toggle-row" htmlFor="biometricToggle">
                  <div className="toggle-row-text">
                    <strong>Enable biometric login</strong>
                    <span>Use Face ID or fingerprint to unlock this app on this device.</span>
                  </div>
                  <span className="switch">
                    <input
                      id="biometricToggle"
                      type="checkbox"
                      checked={biometricOn}
                      onChange={(e) => setBiometricOn(e.target.checked)}
                    />
                    <span className="switch-track" />
                  </span>
                </label>

                {biometricError && <div className="form-error-banner">{biometricError}</div>}

                <div className="button-row">
                  <button type="button" className="btn-secondary" onClick={handleSkip}>
                    Skip
                  </button>
                  <button
                    type="button"
                    className="btn-primary"
                    disabled={!biometricOn || biometricBusy}
                    onClick={handleEnableBiometric}
                  >
                    {biometricBusy ? 'Waiting for biometric…' : 'Continue'}
                  </button>
                </div>
              </>
            ) : (
              <button type="button" className="btn-primary" onClick={handleSkip}>
                Continue to login
                <ArrowRight size={18} />
              </button>
            )}
          </>
        )}

        <div className="footer-note">
          <ShieldCheck size={14} />
          Your data is encrypted and secure
        </div>
      </div>
    </div>
  )
}
