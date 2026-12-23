import { useState } from 'react'
import { login, signup } from '../api/auth.js'

const field = { display: 'block', width: '100%', boxSizing: 'border-box', padding: 8, margin: '4px 0 12px' }

// 백엔드 NoticeExtractionService.DEPARTMENTS와 같은 표기를 쓴다. 대상 판정이 문자열 일치로 이뤄진다.
const DEPARTMENTS = ['컴퓨터공학과', '경영학과', '전자공학과', '기계공학과']
const OTHER = 'OTHER'

export default function SignupPage() {
  const [form, setForm] = useState({
    loginId: '', password: '', passwordCheck: '', nickname: '',
    department: '', otherDepartment: '', grade: '', targetScore: '', rankingOptIn: false,
  })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const bind = (name) => ({
    name,
    value: form[name],
    onChange: (e) => setForm({ ...form, [name]: e.target.value }),
    style: field,
    required: true,
  })

  async function submit(e) {
    e.preventDefault()
    if (form.password !== form.passwordCheck) { setError('비밀번호가 서로 달라요.'); return }
    setSubmitting(true); setError('')
    try {
      await signup({
        loginId: form.loginId,
        password: form.password,
        nickname: form.nickname.trim(),
        department: form.department === OTHER ? form.otherDepartment.trim() : form.department,
        grade: Number(form.grade),
        targetScore: Number(form.targetScore),
        rankingOptIn: form.rankingOptIn,
      })
    } catch (err) {
      setError(err.message)
      setSubmitting(false)
      return
    }
    // 가입은 끝났으므로 자동 로그인에 실패해도 로그인 화면으로 보낸다.
    await login(form).catch(() => {})
    window.location.assign('/login')
  }

  return (
    <main style={{ maxWidth: 360, margin: '48px auto', padding: 16 }}>
      <form onSubmit={submit}>
        <h2>회원가입</h2>
        <label>아이디
          <input {...bind('loginId')} autoComplete="username" pattern="[A-Za-z0-9_]{4,20}"
            title="영문, 숫자, _ 4~20자" placeholder="영문, 숫자, _ 4~20자" />
        </label>
        <label>비밀번호
          <input {...bind('password')} type="password" autoComplete="new-password" pattern="[\x21-\x7E]{8,64}"
            title="영문, 숫자, 기호 8~64자" placeholder="영문, 숫자, 기호 8~64자" />
        </label>
        <label>비밀번호 확인
          <input {...bind('passwordCheck')} type="password" autoComplete="new-password" />
        </label>
        <label>닉네임
          <input {...bind('nickname')} autoComplete="nickname" maxLength={20} />
        </label>
        <label>학과
          <select {...bind('department')}>
            <option value="">선택해 주세요</option>
            {DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}
            <option value={OTHER}>기타 (직접 입력)</option>
          </select>
        </label>
        {form.department === OTHER && (
          <label>학과명
            <input {...bind('otherDepartment')} maxLength={100} placeholder="정식 학과명" />
          </label>
        )}
        <label>학년
          <select {...bind('grade')}>
            <option value="">선택해 주세요</option>
            {[1, 2, 3, 4, 5, 6].map((g) => <option key={g} value={g}>{g}학년</option>)}
          </select>
        </label>
        <label>목표 점수
          <input {...bind('targetScore')} type="number" min={0} max={2147483647} step={1} />
        </label>
        <label style={{ display: 'block', marginBottom: 12 }}>
          <input type="checkbox" name="rankingOptIn" checked={form.rankingOptIn}
            onChange={(e) => setForm({ ...form, rankingOptIn: e.target.checked })} /> 랭킹에 참여할게요 (선택)
        </label>
        {error && <p role="alert" style={{ color: 'crimson' }}>{error}</p>}
        <button type="submit" disabled={submitting}>{submitting ? '가입 중...' : '가입하기'}</button>
        <p>이미 계정이 있나요? <a href="/login">로그인</a></p>
      </form>
    </main>
  )
}
