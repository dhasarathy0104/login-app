import { useNavigate } from 'react-router-dom'
import { UserRound } from 'lucide-react'
import { supabase } from '../supabaseClient'
import { useAuth } from '../context/AuthContext'
import '../styles/dashboard.css'

export default function DashboardPage() {
  const { user } = useAuth()
  const navigate = useNavigate()

  async function handleLogout() {
    await supabase.auth.signOut()
    navigate('/login')
  }

  return (
    <div className="page">
      <div className="dashboard-card">
        <div className="dashboard-avatar">
          <UserRound size={30} />
        </div>
        <h1>You're logged in</h1>
        <p>{user?.email}</p>
        <button type="button" className="btn-primary" onClick={handleLogout}>
          Logout
        </button>
      </div>
    </div>
  )
}
