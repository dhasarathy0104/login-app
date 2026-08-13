import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../supabaseClient'
import { isAppLocked, lockApp, unlockApp } from '../lib/appLock'

const AuthContext = createContext(undefined)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)
  const [locked, setLocked] = useState(() => isAppLocked())

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      setLoading(false)
    })

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
    })

    return () => subscription.subscription.unsubscribe()
  }, [])

  function lock() {
    lockApp()
    setLocked(true)
  }

  function unlock() {
    unlockApp()
    setLocked(false)
  }

  const value = { session, user: session?.user ?? null, loading, locked, lock, unlock }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (ctx === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return ctx
}
