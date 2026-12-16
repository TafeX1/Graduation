import { useEffect } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import AdminDashboard from './Pages/AdminDashboard'

function getAuthenticatedAdmin() {
  try {
    const raw = sessionStorage.getItem('library_user')
    const parsed = raw ? JSON.parse(raw) : null
    return parsed?.token ? parsed : null
  } catch {
    return null
  }
}

export default function App() {
  const user = getAuthenticatedAdmin()
  const isAuthorized = user && user.role === 'admin'

  useEffect(() => {
    if (!user) {
      window.location.replace('/')
    } else if (user.role !== 'admin') {
      window.location.replace('/portal.html')
    }
  }, [user])

  if (!isAuthorized) return null

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/admin.html" element={<AdminDashboard />} />
        <Route path="*" element={<AdminDashboard />} />
      </Routes>
    </BrowserRouter>
  )
}
