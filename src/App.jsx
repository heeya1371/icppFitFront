import Layout from './Layout.jsx'
import AdminPage from './pages/AdminPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import PlannerPage from './pages/PlannerPage.jsx'
import ProgramsPage from './pages/ProgramsPage.jsx'
import ScorePage from './pages/ScorePage.jsx'
import SignupPage from './pages/SignupPage.jsx'
import TimetablePage from './pages/TimetablePage.jsx'

export default function App() {
  return <Layout>{page()}</Layout>
}

function page() {
  const detail = window.location.pathname.match(/^\/programs\/(\d+)$/)
  if (detail) return <ProgramsPage id={Number(detail[1])} />
  switch (window.location.pathname) {
    case '/login': return <LoginPage />
    case '/signup': return <SignupPage />
    case '/score': return <ScorePage />
    case '/timetable': return <TimetablePage />
    case '/planner': return <PlannerPage />
    case '/programs': return <ProgramsPage />
    default: return <AdminPage />
  }
}
