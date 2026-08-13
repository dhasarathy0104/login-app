import { useEffect, useState } from 'react'
import { supabase } from '../supabaseClient'
import EmailField from './EmailField'
import InfoBanner from './InfoBanner'

export default function ForgotPasswordModal({ onClose }) {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState('idle') // idle | sending | sent | error
  const [errorMsg, setErrorMsg] = useState('')

  useEffect(() => {
    function onKeyDown(e) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  async function handleSubmit(e) {
    e.preventDefault()
    if (!email) return
    setStatus('sending')
    setErrorMsg('')

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    })

    if (error) {
      setStatus('error')
      setErrorMsg(error.message)
    } else {
      setStatus('sent')
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <h2>Reset your password</h2>
        <p>Enter your email and we'll send you a link to reset your password.</p>

        {status === 'sent' ? (
          <InfoBanner
            variant="success"
            title="Check your inbox"
            subtitle={`We sent a reset link to ${email}.`}
          />
        ) : (
          <form onSubmit={handleSubmit}>
            {status === 'error' && <div className="form-error-banner">{errorMsg}</div>}
            <EmailField value={email} onChange={setEmail} />
            <button type="submit" className="btn-primary" disabled={status === 'sending'}>
              {status === 'sending' ? 'Sending…' : 'Send reset link'}
            </button>
          </form>
        )}

        <div className="link-center">
          <button type="button" className="btn-link" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
