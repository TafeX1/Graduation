import { BrowserRouter, Route, Routes } from 'react-router-dom'
import AdminDashboard from './Pages/AdminDashboard'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/admin.html" element={<AdminDashboard />} />
        <Route path="*" element={<AdminDashboard />} />
      </Routes>
    </BrowserRouter>
  )
}
