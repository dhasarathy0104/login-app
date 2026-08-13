// "Logout" locks the app rather than fully signing out of Supabase. A real
// sign-out revokes the session entirely, leaving nothing for biometrics to
// unlock (you'd always need your password again). Locking keeps the Supabase
// session valid in the background so biometric unlock can resume it — the
// same pattern banking/consumer apps use for their fingerprint/Face ID lock.

const LOCK_KEY = 'app_locked_v1'

export function lockApp() {
  localStorage.setItem(LOCK_KEY, '1')
}

export function unlockApp() {
  localStorage.removeItem(LOCK_KEY)
}

export function isAppLocked() {
  return localStorage.getItem(LOCK_KEY) === '1'
}
