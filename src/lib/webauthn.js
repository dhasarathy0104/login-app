// Biometric auth here is a LOCAL UNLOCK GATE, not server-verified passkey auth.
// The OS Face ID/fingerprint/Windows Hello prompt is real (via WebAuthn), but the
// result is never checked by a server — it just gates access to the Supabase
// session that's already persisted in this browser (from a prior password login).
//
// residentKey is 'preferred' rather than 'required': not every platform
// authenticator (some Windows Hello/TPM setups included) supports discoverable
// credentials, and requiring one can make the OS fall back to prompting for an
// external security key instead. Using 'preferred' plus storing the credential
// id ourselves works everywhere platform authentication works.

const MARKER_KEY = 'biometric_marker_v1'

export function isWebAuthnSupported() {
  return typeof window !== 'undefined' && !!window.PublicKeyCredential
}

export async function isPlatformAuthenticatorAvailable() {
  if (!isWebAuthnSupported()) return false
  try {
    return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()
  } catch {
    return false
  }
}

function randomChallenge() {
  return crypto.getRandomValues(new Uint8Array(32))
}

function toBase64Url(buffer) {
  const bytes = new Uint8Array(buffer)
  let str = ''
  for (const b of bytes) str += String.fromCharCode(b)
  return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(base64url) {
  const padded = base64url + '='.repeat((4 - (base64url.length % 4)) % 4)
  const base64 = padded.replace(/-/g, '+').replace(/_/g, '/')
  const str = atob(base64)
  const bytes = new Uint8Array(str.length)
  for (let i = 0; i < str.length; i++) bytes[i] = str.charCodeAt(i)
  return bytes.buffer
}

export async function registerBiometricCredential({ userId, email }) {
  const publicKey = {
    challenge: randomChallenge(),
    rp: { name: 'Login App' },
    user: {
      id: new TextEncoder().encode(userId),
      name: email,
      displayName: email,
    },
    pubKeyCredParams: [
      { type: 'public-key', alg: -7 }, // ES256
      { type: 'public-key', alg: -257 }, // RS256
    ],
    authenticatorSelection: {
      authenticatorAttachment: 'platform',
      residentKey: 'preferred',
      userVerification: 'required',
    },
    timeout: 60000,
    attestation: 'none',
  }
  const credential = await navigator.credentials.create({ publicKey })
  return { credential, credentialId: toBase64Url(credential.rawId) }
}

export async function getBiometricAssertion(credentialId) {
  const publicKey = {
    challenge: randomChallenge(),
    userVerification: 'required',
    timeout: 60000,
  }
  if (credentialId) {
    publicKey.allowCredentials = [
      { type: 'public-key', id: fromBase64Url(credentialId), transports: ['internal'] },
    ]
  }
  return navigator.credentials.get({ publicKey })
}

export function decodeUserHandle(assertion) {
  const buf = assertion?.response?.userHandle
  return buf ? new TextDecoder().decode(buf) : null
}

export function setBiometricMarker(userId, email, credentialId) {
  localStorage.setItem(MARKER_KEY, JSON.stringify({ userId, email, credentialId }))
}

export function getBiometricMarker() {
  try {
    return JSON.parse(localStorage.getItem(MARKER_KEY))
  } catch {
    return null
  }
}

export function clearBiometricMarker() {
  localStorage.removeItem(MARKER_KEY)
}
