import { useEffect } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import Dashboard from './Pages/Dashboard'

function getAuthenticatedUser() {
  try {
    const raw = sessionStorage.getItem('library_user')
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export default function App() {
  const user = getAuthenticatedUser()

  useEffect(() => {
    if (!user) {
      window.location.replace('/')
    }
  }, [user])

  if (!user) return null

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/portal.html" element={<Dashboard />} />
        <Route path="*" element={<Dashboard />} />
      </Routes>
    </BrowserRouter>
  )
}
