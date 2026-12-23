import AdminPage from './pages/AdminPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import ProgramsPage from './pages/ProgramsPage.jsx'
import SignupPage from './pages/SignupPage.jsx'
import TimetablePage from './pages/TimetablePage.jsx'

export default function App() {
  const detail = window.location.pathname.match(/^\/programs\/(\d+)$/)
  if (detail) return <ProgramsPage id={Number(detail[1])} />
  switch (window.location.pathname) {
    case '/login': return <LoginPage />
    case '/signup': return <SignupPage />
    case '/timetable': return <TimetablePage />
    case '/programs': return <ProgramsPage />
    default: return <AdminPage />
  }
}
