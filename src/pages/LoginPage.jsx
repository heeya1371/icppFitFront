import { useState } from 'react'
import { login, loginAdmin } from '../api/auth.js'
import { Logo } from '../Shell.jsx'
import { ErrorBox, Field } from '../ui.jsx'

/** 로그인에 성공하면 App이 알맞은 화면으로 옮긴다. */
export default function LoginPage({ admin = false }) {
  const [loginId, setLoginId] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setSubmitting(true); setError('')
    try {
      await (admin ? loginAdmin : login)({ loginId, password })
    } catch (err) {
      setError(err.message)
      setSubmitting(false)
    }
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <form onSubmit={submit} className="card w-full max-w-[480px] px-6 py-9 sm:px-10">
        <Logo />
        <h1 className="mt-7 text-[26px] font-bold">{admin ? '관리자 로그인' : '반가워요!'}</h1>
        <p className="mt-1.5 text-[15px] text-muted">
          {admin ? '관리자 권한이 있는 계정만 들어갈 수 있어요.' : '로그인하고 내 비교과 활동을 확인해요.'}
        </p>
        <div className="mt-7 space-y-4">
          <Field label="아이디">
            <input className="input" name="loginId" autoComplete="username" required placeholder="아이디를 입력해 주세요"
              value={loginId} onChange={(e) => setLoginId(e.target.value)} />
          </Field>
          <Field label="비밀번호">
            <input className="input" name="password" type="password" autoComplete="current-password" required
              placeholder="비밀번호를 입력해 주세요" value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>
        </div>
        {error && <ErrorBox>{error}</ErrorBox>}
        <button type="submit" className="btn-primary mt-6 w-full py-3 text-base" disabled={submitting}>
          {submitting ? '로그인 중...' : '로그인'}
        </button>
        {!admin && (
          <p className="mt-5 text-center text-sm text-muted">아직 계정이 없나요? <a className="link" href="/signup">회원가입</a></p>
        )}
      </form>
      <p className="mt-5 text-center text-[13px] text-muted">연결된 서비스가 준비되지 않았다면 로그인할 수 없어요.</p>
      <a className="link mt-2 text-sm" href={admin ? '/login' : '/admin/login'}>{admin ? '학생 로그인' : '관리자 로그인'}</a>
    </main>
  )
}
