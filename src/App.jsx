import AdminPage from './pages/AdminPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import SignupPage from './pages/SignupPage.jsx'

export default function App() {
  switch (window.location.pathname) {
    case '/login': return <LoginPage />
    case '/signup': return <SignupPage />
    default: return <AdminPage />
  }
}
