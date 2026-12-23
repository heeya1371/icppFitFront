import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { getMe } from './api/auth.js'
import { getToken, onTokenChange } from './api/client.js'
import { Redirect, useLinkNavigation, usePath } from './nav.js'
import { SessionContext } from './session.js'
import Shell from './Shell.jsx'
import { ErrorBox, Loading } from './ui.jsx'
import AdminDashboard from './pages/AdminDashboard.jsx'
import AdminProgramsPage from './pages/AdminProgramsPage.jsx'
import DashboardPage from './pages/DashboardPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import NoticePage from './pages/NoticePage.jsx'
import PlannerPage from './pages/PlannerPage.jsx'
import ProfilePage from './pages/ProfilePage.jsx'
import ProgramsPage from './pages/ProgramsPage.jsx'
import ScorePage from './pages/ScorePage.jsx'
import SignupPage from './pages/SignupPage.jsx'
import TimetablePage from './pages/TimetablePage.jsx'

export default function App() {
  useLinkNavigation()
  const path = usePath()
  const token = useSyncExternalStore(onTokenChange, getToken)
  const [loaded, setLoaded] = useState({ token: null, me: null, error: '' })

  const load = useCallback(() => {
    if (!token) return () => {}
    let ignore = false
    getMe()
      .then((me) => { if (!ignore) setLoaded({ token, me, error: '' }) })
      // 만료된 토큰은 client가 지우므로 아래에서 로그인 화면으로 간다
      .catch((e) => { if (!ignore) setLoaded({ token, me: null, error: e.message }) })
    return () => { ignore = true }
  }, [token])
  useEffect(() => load(), [load])

  const session = useMemo(() => ({
    me: loaded.me, setMe: (me) => setLoaded((s) => ({ ...s, me })),
  }), [loaded.me])

  const guest = guestPage(path)
  if (!token) {
    return guest ?? <Redirect to={path === '/' ? '/login'
      : `${path.startsWith('/admin') ? '/admin/login' : '/login'}?next=${path}`} />
  }
  if (loaded.token !== token) return <Loading />
  if (!loaded.me) {
    return <div className="mx-auto max-w-md px-4 py-16"><ErrorBox onRetry={load}>{loaded.error}</ErrorBox></div>
  }
  const admin = loaded.me.role === 'ADMIN'
  if (guest) return <Redirect to={afterLogin(admin)} />

  return (
    <SessionContext value={session}>
      <Shell>{admin ? adminPage(path) : studentPage(path)}</Shell>
    </SessionContext>
  )
}

function guestPage(path) {
  switch (path) {
    case '/login': return <LoginPage key="student" />
    case '/admin/login': return <LoginPage key="admin" admin />
    case '/signup': return <SignupPage />
    default: return null
  }
}

/** 로그인 전에 보려던 화면. 사이트 밖의 주소로는 보내지 않는다. */
function afterLogin(admin) {
  const next = new URLSearchParams(window.location.search).get('next') ?? ''
  if (/^\/(admin|planner|score|timetable|me|programs)(\/[a-z]+)?(\/\d+)?$/.test(next)) return next
  return admin ? '/admin' : '/'
}

const idIn = (path, prefix) => (path.startsWith(prefix) && /^\d+$/.test(path.slice(prefix.length))
  ? Number(path.slice(prefix.length)) : null)

function studentPage(path) {
  const id = idIn(path, '/programs/')
  if (id) return <ProgramsPage key={id} id={id} />
  switch (path) {
    case '/': return <DashboardPage />
    case '/planner': return <PlannerPage />
    case '/programs': return <ProgramsPage key="list" />
    case '/timetable': return <TimetablePage />
    case '/score': return <ScorePage />
    case '/me': return <ProfilePage />
    default: return path.startsWith('/admin') ? <ErrorBox>관리자만 볼 수 있는 화면이에요.</ErrorBox> : <Redirect to="/" />
  }
}

function adminPage(path) {
  const shared = idIn(path, '/programs/')   // 학생용 공유 링크
  if (shared) return <Redirect to={`/admin/programs/${shared}`} />
  const id = idIn(path, '/admin/programs/')
  if (id) return <AdminProgramsPage key={id} id={id} />
  const editId = idIn(path, '/admin/notices/')
  if (editId) return <NoticePage key={editId} id={editId} />
  switch (path) {
    case '/admin': return <AdminDashboard />
    case '/admin/programs': return <AdminProgramsPage key="list" />
    case '/admin/notices': return <NoticePage key="new" />
    default: return <Redirect to="/admin" />
  }
}
