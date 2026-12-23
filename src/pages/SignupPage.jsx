import { useState } from 'react'
import { login, signup } from '../api/auth.js'
import { navigate } from '../nav.js'
import { Logo } from '../Shell.jsx'
import { ErrorBox, Field } from '../ui.jsx'
import ProfileFields from './ProfileFields.jsx'
import { profileBody, profileForm } from './profileForm.js'

export default function SignupPage() {
  const [form, setForm] = useState({ loginId: '', password: '', passwordCheck: '', ...profileForm() })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const bind = (name) => ({
    name, value: form[name], onChange: (e) => setForm({ ...form, [name]: e.target.value }), className: 'input', required: true,
  })

  async function submit(e) {
    e.preventDefault()
    if (form.password !== form.passwordCheck) { setError('비밀번호가 서로 달라요.'); return }
    setSubmitting(true); setError('')
    try {
      await signup({ loginId: form.loginId, password: form.password, ...profileBody(form) })
    } catch (err) {
      setError(err.message)
      setSubmitting(false)
      return
    }
    // 가입은 끝났으므로 자동 로그인에 실패하면 로그인 화면으로 보낸다.
    await login(form).catch(() => navigate('/login'))
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <form onSubmit={submit} className="card w-full max-w-[480px] px-6 py-9 sm:px-10">
        <Logo />
        <h1 className="mt-7 text-[26px] font-bold">회원가입</h1>
        <p className="mt-1.5 text-[15px] text-muted">학과와 학년은 참여할 수 있는 프로그램을 찾는 데 써요.</p>
        <div className="mt-7 space-y-4">
          <Field label="아이디">
            <input {...bind('loginId')} autoComplete="username" pattern="[A-Za-z0-9_]{4,20}"
              title="영문, 숫자, _ 4~20자" placeholder="영문, 숫자, _ 4~20자" />
          </Field>
          <Field label="비밀번호">
            <input {...bind('password')} type="password" autoComplete="new-password" pattern="[\x21-\x7E]{8,64}"
              title="영문, 숫자, 기호 8~64자" placeholder="영문, 숫자, 기호 8~64자" />
          </Field>
          <Field label="비밀번호 확인"><input {...bind('passwordCheck')} type="password" autoComplete="new-password" /></Field>
          <ProfileFields form={form} setForm={setForm} />
        </div>
        {error && <ErrorBox>{error}</ErrorBox>}
        <button type="submit" className="btn-primary mt-6 w-full py-3 text-base" disabled={submitting}>
          {submitting ? '가입 중...' : '가입하기'}
        </button>
        <p className="mt-5 text-center text-sm text-muted">이미 계정이 있나요? <a className="link" href="/login">로그인</a></p>
      </form>
    </main>
  )
}
