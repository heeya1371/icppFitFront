import AdminPage from './pages/AdminPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import SignupPage from './pages/SignupPage.jsx'
import TimetablePage from './pages/TimetablePage.jsx'

export default function App() {
  switch (window.location.pathname) {
    case '/login': return <LoginPage />
    case '/signup': return <SignupPage />
    case '/timetable': return <TimetablePage />
    default: return <AdminPage />
  }
}
