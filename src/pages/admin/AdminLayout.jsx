
import { useState } from 'react'
import { Outlet, useNavigate } from 'react-router-dom'
import { Menu, X } from 'lucide-react'

import { useAuth } from '../../context/AuthContext'
import AdminSidebar from './AdminSidebar'

import './AdminLayout.css'

export default function AdminLayout() {
  const { logout } = useAuth()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const handleLogout = async () => {
    try {
      await logout()
      navigate('/admin/login')
    } catch (error) {
      console.error(error.message)
    }
  }

  const closeSidebar = () => setSidebarOpen(false)

  return (
    <div className={`admin-layout ${sidebarOpen ? 'sidebar-open' : ''}`}>
      <button
        className="admin-mobile-menu"
        onClick={() => setSidebarOpen(!sidebarOpen)}
        aria-label={sidebarOpen ? 'Close menu' : 'Open menu'}
      >
        {sidebarOpen ? <X size={24} /> : <Menu size={24} />}
      </button>

      {sidebarOpen && (
        <div
          className="admin-sidebar-overlay"
          onClick={closeSidebar}
        />
      )}

      <div className="admin-sidebar-wrapper">
        <AdminSidebar
          onLogout={handleLogout}
          onNavigate={closeSidebar}
        />
      </div>

      <main className="admin-main">
        <Outlet />
      </main>
    </div>
  )
}
