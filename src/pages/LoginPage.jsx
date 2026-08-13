import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ShieldCheck, ArrowRight } from 'lucide-react'
import { supabase } from '../supabaseClient'
import EmailField from '../components/EmailField'
import PasswordField from '../components/PasswordField'
import BiometricButtons from '../components/BiometricButtons'
import InfoBanner from '../components/InfoBanner'
import ForgotPasswordModal from '../components/ForgotPasswordModal'
import { useAuth } from '../context/AuthContext'
import {
  isWebAuthnSupported,
  isPlatformAuthenticatorAvailable,
  registerBiometricCredential,
  getBiometricAssertion,
  getBiometricMarker,
  setBiometricMarker,
} from '../lib/webauthn'
import '../styles/auth.css'

export default function LoginPage() {
  const navigate = useNavigate()
  const { unlock } = useAuth()

  const [step, setStep] = useState('form') // form | biometric-offer
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState('')
  const [forgotOpen, setForgotOpen] = useState(false)

  const [checkingBiometric, setCheckingBiometric] = useState(true)
  const [biometricAvailable, setBiometricAvailable] = useState(false) // platform authenticator exists at all
  const [biometricReady, setBiometricReady] = useState(false) // marker + session present -> buttons enabled
  const [biometricBusy, setBiometricBusy] = useState(false)
  const [biometricNotice, setBiometricNotice] = useState('')

  // Post-login biometric enrollment offer (for users who never got the chance to
  // opt in at signup, e.g. because email confirmation delayed their first session)
  const [enrollUser, setEnrollUser] = useState(null)
  const [enrollOn, setEnrollOn] = useState(true)
  const [enrollBusy, setEnrollBusy] = useState(false)
  const [enrollError, setEnrollError] = useState('')

  useEffect(() => {
    let cancelled = false

    async function checkBiometricState() {
      const supported = isWebAuthnSupported()
      const platformOk = supported && (await isPlatformAuthenticatorAvailable())
      const marker = getBiometricMarker()
      const {
        data: { session },
      } = await supabase.auth.getSession()

      if (cancelled) return
      setBiometricAvailable(platformOk)
      setBiometricReady(platformOk && !!marker && !!session)
      setCheckingBiometric(false)
    }

    checkBiometricState()
    return () => {
      cancelled = true
    }
  }, [])

  async function handleBiometricLogin() {
    setBiometricNotice('')
    setBiometricBusy(true)
    try {
      const marker = getBiometricMarker()
      await getBiometricAssertion(marker?.credentialId)
      const {
        data: { session },
      } = await supabase.auth.getSession()

      if (session) {
        unlock()
        navigate('/dashboard')
      } else {
        setBiometricNotice('Your session expired. Please log in with your password.')
        setBiometricReady(false)
      }
    } catch (err) {
      setBiometricNotice(
        err?.name === 'NotAllowedError' ? 'Biometric sign-in was cancelled.' : 'Biometric sign-in failed.'
      )
    } finally {
      setBiometricBusy(false)
    }
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setFormError('')
    setSubmitting(true)

    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    setSubmitting(false)

    if (error) {
      setFormError(error.message)
      return
    }

    unlock()

    const marker = getBiometricMarker()
    const alreadyEnrolled = marker?.userId === data.user.id

    if (biometricAvailable && !alreadyEnrolled) {
      setEnrollUser(data.user)
      setStep('biometric-offer')
      return
    }

    navigate('/dashboard')
  }

  async function handleEnableBiometric() {
    if (!enrollUser) return
    setEnrollBusy(true)
    setEnrollError('')

    try {
      const { credentialId } = await registerBiometricCredential({
        userId: enrollUser.id,
        email: enrollUser.email,
      })
      await supabase.auth.updateUser({ data: { biometric_enabled: true } })
      setBiometricMarker(enrollUser.id, enrollUser.email, credentialId)
      navigate('/dashboard')
    } catch (err) {
      setEnrollError(
        err?.name === 'NotAllowedError'
          ? 'Biometric setup was cancelled.'
          : 'Could not set up biometric login on this device.'
      )
    } finally {
      setEnrollBusy(false)
    }
  }

  function handleSkipEnroll() {
    navigate('/dashboard')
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
              <h1>Welcome back</h1>
              <p>Authenticate using your biometric to continue</p>
            </div>

            {!checkingBiometric && biometricAvailable && (
              <>
                <BiometricButtons
                  enabled={biometricReady && !biometricBusy}
                  onFingerprint={handleBiometricLogin}
                  onFaceId={handleBiometricLogin}
                  hint="Sign in with your password once to enable biometric unlock on this device."
                />

                {biometricNotice && <InfoBanner variant="error" title={biometricNotice} />}

                <div className="divider-or">or</div>
              </>
            )}

            <form onSubmit={handleSubmit}>
              {formError && <div className="form-error-banner">{formError}</div>}

              <EmailField value={email} onChange={setEmail} label="Email" />
              <PasswordField value={password} onChange={setPassword} />

              <button type="submit" className="btn-primary" disabled={submitting}>
                {submitting ? 'Logging in…' : 'Login'}
                {!submitting && <ArrowRight size={18} />}
              </button>
            </form>

            <div className="link-center">
              <button type="button" className="btn-link" onClick={() => setForgotOpen(true)}>
                Forgot password?
              </button>
            </div>

            <div className="link-center" style={{ marginTop: 8 }}>
              <span style={{ fontSize: 14, color: 'var(--color-text-muted)' }}>New here? </span>
              <Link className="link-muted" to="/register">
                Create an account
              </Link>
            </div>
          </>
        )}

        {step === 'biometric-offer' && (
          <>
            <div className="auth-heading">
              <h1>You're logged in</h1>
              <p>Want faster sign-in next time?</p>
            </div>

            <InfoBanner variant="success" title="Identity verified" subtitle="You're signed in successfully." />

            <label className="toggle-row" htmlFor="loginBiometricToggle">
              <div className="toggle-row-text">
                <strong>Enable biometric login</strong>
                <span>Use Face ID or fingerprint to unlock this app on this device.</span>
              </div>
              <span className="switch">
                <input
                  id="loginBiometricToggle"
                  type="checkbox"
                  checked={enrollOn}
                  onChange={(e) => setEnrollOn(e.target.checked)}
                />
                <span className="switch-track" />
              </span>
            </label>

            {enrollError && <div className="form-error-banner">{enrollError}</div>}

            <div className="button-row">
              <button type="button" className="btn-secondary" onClick={handleSkipEnroll}>
                Skip
              </button>
              <button
                type="button"
                className="btn-primary"
                disabled={!enrollOn || enrollBusy}
                onClick={handleEnableBiometric}
              >
                {enrollBusy ? 'Waiting for biometric…' : 'Continue'}
              </button>
            </div>
          </>
        )}

        <div className="footer-note">
          <ShieldCheck size={14} />
          Your data is encrypted and secure
        </div>
      </div>

      {forgotOpen && <ForgotPasswordModal onClose={() => setForgotOpen(false)} />}
    </div>
  )
}
