import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function ProtectedRoute() {
  const { session, loading, locked } = useAuth()

  if (loading) return null
  if (!session || locked) return <Navigate to="/login" replace />

  return <Outlet />
}
