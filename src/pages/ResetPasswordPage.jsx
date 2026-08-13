import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ShieldCheck, ArrowRight } from 'lucide-react'
import { supabase } from '../supabaseClient'
import { useAuth } from '../context/AuthContext'
import PasswordField from '../components/PasswordField'
import InfoBanner from '../components/InfoBanner'
import '../styles/auth.css'

export default function ResetPasswordPage() {
  const navigate = useNavigate()
  const { unlock } = useAuth()

  // checking: waiting to see if this visit came from a valid recovery link
  // ready: show the new-password form
  // invalid: no recovery session showed up in time
  // success: password updated
  const [status, setStatus] = useState('checking')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let handled = false

    const { data: subscription } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        handled = true
        setStatus('ready')
      }
    })

    // Supabase may have already processed the recovery link before this
    // effect subscribed (fast page load) -- fall back to checking for a
    // session directly before giving up and calling the link invalid.
    const timer = setTimeout(async () => {
      if (handled) return
      const {
        data: { session },
      } = await supabase.auth.getSession()
      setStatus(session ? 'ready' : 'invalid')
    }, 2500)

    return () => {
      subscription.subscription.unsubscribe()
      clearTimeout(timer)
    }
  }, [])

  function validate() {
    const next = {}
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
    const { error } = await supabase.auth.updateUser({ password })
    setSubmitting(false)

    if (error) {
      setFormError(error.message)
      return
    }

    setStatus('success')
  }

  function handleContinue() {
    unlock()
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

        {status === 'checking' && (
          <div className="auth-heading">
            <h1>Checking your link…</h1>
            <p>Hang on a moment.</p>
          </div>
        )}

        {status === 'invalid' && (
          <>
            <div className="auth-heading">
              <h1>Link expired</h1>
              <p>This password reset link is invalid or has expired.</p>
            </div>
            <div className="link-center">
              <Link className="link-muted" to="/login">
                Back to login
              </Link>
            </div>
          </>
        )}

        {status === 'ready' && (
          <>
            <div className="auth-heading">
              <h1>Set a new password</h1>
              <p>Choose a new password for your account.</p>
            </div>

            <form onSubmit={handleSubmit}>
              {formError && <div className="form-error-banner">{formError}</div>}

              <PasswordField
                id="newPassword"
                label="New password"
                value={password}
                onChange={setPassword}
                error={errors.password}
                placeholder="Create a new password"
                autoComplete="new-password"
              />
              <PasswordField
                id="confirmNewPassword"
                label="Confirm new password"
                value={confirmPassword}
                onChange={setConfirmPassword}
                error={errors.confirmPassword}
                placeholder="Re-enter your new password"
                autoComplete="new-password"
              />

              <button type="submit" className="btn-primary" disabled={submitting}>
                {submitting ? 'Updating…' : 'Update password'}
                {!submitting && <ArrowRight size={18} />}
              </button>
            </form>
          </>
        )}

        {status === 'success' && (
          <>
            <div className="auth-heading">
              <h1>Password updated</h1>
              <p>You're signed in with your new password.</p>
            </div>

            <InfoBanner variant="success" title="Identity verified" subtitle="Your password was changed successfully." />

            <button type="button" className="btn-primary" onClick={handleContinue}>
              Continue to dashboard
              <ArrowRight size={18} />
            </button>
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
