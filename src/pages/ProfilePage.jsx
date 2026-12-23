import { useState } from 'react'
import { updateMe } from '../api/auth.js'
import { useSession } from '../session.js'
import { ErrorBox, PageHead } from '../ui.jsx'
import ProfileFields from './ProfileFields.jsx'
import { profileBody, profileForm } from './profileForm.js'

export default function ProfilePage() {
  const { me, setMe } = useSession()
  const [form, setForm] = useState(() => profileForm(me))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setBusy(true); setError(''); setSaved(false)
    try {
      setMe(await updateMe(profileBody(form)))
      setSaved(true)
    } catch (err) { setError(err.message) } finally { setBusy(false) }
  }

  return (
    <>
      <PageHead title="내 정보" desc="학과와 학년을 바꾸면 프로그램 판정에 바로 반영돼요." />
      <form onSubmit={submit} className="card max-w-xl space-y-4 p-6">
        <div><span className="label">아이디</span><p className="text-[15px] text-muted">{me.loginId}</p></div>
        <ProfileFields form={form} setForm={(next) => { setForm(next); setSaved(false) }} />
        {error && <ErrorBox>{error}</ErrorBox>}
        <div className="flex items-center gap-3">
          <button type="submit" className="btn-primary" disabled={busy}>{busy ? '저장 중...' : '저장'}</button>
          <span role="status" className="text-sm text-brand">{saved && '저장했어요.'}</span>
        </div>
      </form>
    </>
  )
}
