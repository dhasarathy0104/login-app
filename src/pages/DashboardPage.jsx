import { useNavigate } from 'react-router-dom'
import { UserRound } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import '../styles/dashboard.css'

export default function DashboardPage() {
  const { user, lock } = useAuth()
  const navigate = useNavigate()

  function handleLogout() {
    lock()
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
