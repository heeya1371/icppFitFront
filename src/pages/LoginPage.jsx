import { useEffect, useState } from 'react'
import { getMe, login, logout } from '../api/auth.js'
import { getToken } from '../api/client.js'

const field = { display: 'block', width: '100%', boxSizing: 'border-box', padding: 8, margin: '4px 0 12px' }

export default function LoginPage() {
  const [loginId, setLoginId] = useState('')
  const [password, setPassword] = useState('')
  /** @type {[import('../api/types').Profile | null, Function]} */
  const [user, setUser] = useState(null)
  const [error, setError] = useState('')
  const [checking, setChecking] = useState(() => Boolean(getToken()))
  const [submitting, setSubmitting] = useState(false)

  // 저장된 토큰이 있으면 로그인 상태를 복원한다.
  useEffect(() => {
    if (!getToken()) return
    let ignore = false
    getMe()
      .then((me) => { if (!ignore) setUser(me) })
      .catch((e) => { if (!ignore && e.status !== 401) setError(e.message) })
      .finally(() => { if (!ignore) setChecking(false) })
    return () => { ignore = true }
  }, [])

  async function submit(e) {
    e.preventDefault()
    setSubmitting(true); setError('')
    try {
      await login({ loginId, password })
      // 로그인이 필요한 화면에서 왔으면 돌려보낸다. 다른 주소로는 보내지 않는다.
      const next = new URLSearchParams(window.location.search).get('next')
      if (/^\/(planner|score|programs(\/\d+)?)$/.test(next ?? '')) { window.location.assign(next); return }
      setUser(await getMe())
      setPassword('')
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main style={{ maxWidth: 360, margin: '48px auto', padding: 16 }}>
      {checking ? <p>로그인 상태를 확인하고 있어요.</p> : user ? (
        <>
          <h2>{user.nickname}님, 반가워요</h2>
          <p>{[user.department, user.grade && `${user.grade}학년`].filter(Boolean).join(' · ')}</p>
          <p>목표 점수 {user.targetScore}점</p>
          <p><a href="/planner">AI 플래너</a></p>
          <p><a href="/programs">비교과 프로그램</a></p>
          <p><a href="/timetable">내 시간표</a></p>
          <p><a href="/score">내 점수</a></p>
          {user.role === 'ADMIN' && <p><a href="/">공지 등록 화면으로</a></p>}
          <button type="button" onClick={() => { logout(); setUser(null) }}>로그아웃</button>
        </>
      ) : (
        <form onSubmit={submit}>
          <h2>로그인</h2>
          <label>아이디
            <input style={field} name="loginId" autoComplete="username" required
              value={loginId} onChange={(e) => setLoginId(e.target.value)} />
          </label>
          <label>비밀번호
            <input style={field} name="password" type="password" autoComplete="current-password" required
              value={password} onChange={(e) => setPassword(e.target.value)} />
          </label>
          {error && <p role="alert" style={{ color: 'crimson' }}>{error}</p>}
          <button type="submit" disabled={submitting}>{submitting ? '로그인 중...' : '로그인'}</button>
          <p>계정이 없나요? <a href="/signup">회원가입</a></p>
        </form>
      )}
    </main>
  )
}
