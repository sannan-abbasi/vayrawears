import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'

export default function ProtectedRoute({ children }) {
  const { user, loading: authLoading } = useAuth()

  const [isAdmin, setIsAdmin] = useState(false)
  const [checking, setChecking] = useState(true)

  useEffect(() => {
    let active = true

    if (authLoading) return

    if (!user) {
      setIsAdmin(false)
      setChecking(false)
      return
    }

    setChecking(true)

    const checkAdmin = async () => {
      const { data, error } = await supabase.rpc('is_admin')

      if (!active) return

      setIsAdmin(!error && data === true)
      setChecking(false)
    }

    checkAdmin()

    return () => {
      active = false
    }
  }, [user, authLoading])

  if (authLoading || checking) {
    return <p>Checking admin access...</p>
  }

  if (!user) {
    return <Navigate to="/admin/login" replace />
  }

  if (!isAdmin) {
    return <p>Access denied. This account is not an administrator.</p>
  }

  return children
}