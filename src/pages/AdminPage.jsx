import { useEffect, useState } from 'react'
import { getMe } from '../api/auth.js'
import { getToken, request } from '../api/client.js'

const v = (x) => x ?? ''
const orNull = (x) => (x === '' || x === undefined ? null : x)
const box = { border: '1px solid #ccc', borderRadius: 8, padding: 12, marginBottom: 12 }
const input = { padding: 6, marginRight: 8 }
const AI_TIMEOUT = 30_000

/** 직접 입력용 빈 초안. 대상은 비워 두어야 '확인 필요'로 판정된다. (빈 항목을 넣으면 전체 대상이 된다) */
const emptyDraft = () => ({
  title: '', organizer: '', place: '', score: null, applyDeadline: null, scheduleType: 'FIXED',
  officialAttendance: false, sessions: [{ startAt: '', endAt: '' }], targets: [], tags: [], warnings: [],
})

/** 제한 시간 안에 끝나지 않으면 실패로 본다. 늦게 온 결과는 버려진다. */
function withTimeout(promise) {
  let timer
  const late = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error('AI 응답이 늦어요. 직접 입력해 주세요.')), AI_TIMEOUT)
  })
  return Promise.race([promise, late]).finally(() => clearTimeout(timer))
}

/** 화면 안내용 검사다. 실제 권한은 백엔드가 /api/admin/**에서 검사한다. */
export default function AdminPage() {
  const [state, setState] = useState(() => (getToken() ? 'checking' : 'denied'))
  const [error, setError] = useState('')

  useEffect(() => {
    if (!getToken()) return
    let ignore = false
    getMe()
      .then((me) => { if (!ignore) setState(me.role === 'ADMIN' ? 'ok' : 'denied') })
      .catch((e) => {
        if (ignore) return
        if (e.status !== 401) setError(e.message)
        setState('denied')
      })
    return () => { ignore = true }
  }, [])

  if (state === 'ok') return <NoticeForm />
  return (
    <main style={{ maxWidth: 360, margin: '48px auto', padding: 16 }}>
      {state === 'checking' ? <p>권한을 확인하고 있어요.</p> : (
        <>
          <p role="alert">{error || '관리자만 볼 수 있는 화면이에요.'}</p>
          <a href="/login">로그인 화면으로</a>
        </>
      )}
    </main>
  )
}

function NoticeForm() {
  const [text, setText] = useState('')
  const [draft, setDraft] = useState(null)
  const [tagsText, setTagsText] = useState('')
  const [msg, setMsg] = useState(null)
  const [loading, setLoading] = useState(false)

  const set = (k, val) => setDraft({ ...draft, [k]: val })
  const setSession = (i, k, val) =>
    set('sessions', draft.sessions.map((s, j) => (j === i ? { ...s, [k]: val } : s)))
  const setTarget = (i, k, val) =>
    set('targets', draft.targets.map((t, j) => (j === i ? { ...t, [k]: val } : t)))

  function openManual() {
    setDraft(emptyDraft()); setTagsText('')
  }

  async function extract() {
    setLoading(true); setMsg(null); setDraft(null)
    try {
      const data = await withTimeout(request('/admin/programs/extract', { method: 'POST', body: text }))
      setDraft({ ...data, sessions: data.sessions ?? [], targets: data.targets ?? [], warnings: data.warnings ?? [] })
      setTagsText((data.tags ?? []).join(', '))
    } catch (e) {
      setMsg({ error: true, text: e.message })
      // 로그인·권한 문제가 아니면 AI 없이도 등록할 수 있게 빈 폼을 연다
      if (e.status !== 401 && e.status !== 403) openManual()
    } finally {
      setLoading(false)
    }
  }

  async function save() {
    const body = {
      draft: {
        ...draft,
        score: draft.score === '' ? null : draft.score,
        applyDeadline: orNull(draft.applyDeadline),
        tags: tagsText.split(',').map((t) => t.trim()).filter(Boolean),
        sessions: draft.sessions.map((s) => ({ startAt: orNull(s.startAt), endAt: orNull(s.endAt) })),
        targets: draft.targets.map((t) => ({
          department: orNull(t.department),
          grade: t.grade === '' || t.grade == null ? null : Number(t.grade),
        })),
      },
      sourceText: text,
    }
    try {
      const data = await request('/admin/programs', { method: 'POST', body })
      setMsg({ error: false, text: `저장했어요. (ID ${data.id})` })
      setDraft(null); setText('')
    } catch (e) {
      setMsg({ error: true, text: e.message })
    }
  }

  return (
    <div style={{ maxWidth: 720, margin: '24px auto', padding: 16, textAlign: 'left' }}>
      <h2>공지 등록 (관리자)</h2>

      <textarea rows={8} style={{ width: '100%' }} value={text}
        placeholder="공지 글을 붙여 넣으세요" onChange={(e) => setText(e.target.value)} />
      <button onClick={extract} disabled={loading || !text.trim()}>
        {loading ? 'AI가 읽는 중...' : 'AI로 분석'}
      </button>
      {!draft && (
        <button type="button" style={{ marginLeft: 8 }} disabled={loading}
          onClick={() => { setMsg(null); openManual() }}>직접 입력</button>
      )}

      {msg && <p style={{ color: msg.error ? 'crimson' : 'green' }}>{msg.text}</p>}

      {draft && (
        <div style={{ marginTop: 16 }}>
          {draft.warnings.length > 0 && (
            <div style={{ ...box, background: '#fff6d6' }}>
              <b>확인이 필요해요</b>
              <ul>{draft.warnings.map((w, i) => <li key={i}>{w}</li>)}</ul>
            </div>
          )}

          <div style={box}>
            <p>제목 <input style={{ ...input, width: '80%' }} value={v(draft.title)} onChange={(e) => set('title', e.target.value)} /></p>
            <p>주관 <input style={input} value={v(draft.organizer)} onChange={(e) => set('organizer', e.target.value)} />
               장소 <input style={input} value={v(draft.place)} onChange={(e) => set('place', e.target.value)} /></p>
            <p>점수 <input type="number" style={{ ...input, width: 60 }} value={v(draft.score)}
                 onChange={(e) => set('score', e.target.value === '' ? null : Number(e.target.value))} />
               신청 마감 <input type="datetime-local" style={input} value={v(draft.applyDeadline)}
                 onChange={(e) => set('applyDeadline', e.target.value)} /></p>
            <p>유형 <select value={v(draft.scheduleType) || 'UNKNOWN'} onChange={(e) => set('scheduleType', e.target.value)}>
                 <option value="FIXED">정해진 일시</option>
                 <option value="ALWAYS">상시</option>
                 <option value="UNKNOWN">일시 불명</option>
               </select>
               <label style={{ marginLeft: 12 }}>
                 <input type="checkbox" checked={draft.officialAttendance ?? false}
                   onChange={(e) => set('officialAttendance', e.target.checked)} /> 공인출석 가능
               </label></p>
            <p>태그 <input style={{ ...input, width: '70%' }} value={tagsText} placeholder="쉼표로 구분"
                 onChange={(e) => setTagsText(e.target.value)} /></p>
          </div>

          <div style={box}>
            <b>회차</b>
            {draft.sessions.map((s, i) => (
              <p key={i}>
                <input type="datetime-local" style={input} value={v(s.startAt)} onChange={(e) => setSession(i, 'startAt', e.target.value)} />
                ~ <input type="datetime-local" style={input} value={v(s.endAt)} onChange={(e) => setSession(i, 'endAt', e.target.value)} />
                <button onClick={() => set('sessions', draft.sessions.filter((_, j) => j !== i))}>삭제</button>
              </p>
            ))}
            <button onClick={() => set('sessions', [...draft.sessions, { startAt: '', endAt: '' }])}>회차 추가</button>
          </div>

          <div style={box}>
            <b>대상</b> <small>(학과·학년을 비우면 전체, 항목이 없으면 확인 필요)</small>
            {draft.targets.map((t, i) => (
              <p key={i}>
                학과 <input style={input} value={v(t.department)} onChange={(e) => setTarget(i, 'department', e.target.value)} />
                학년 <input type="number" style={{ ...input, width: 50 }} value={v(t.grade)} onChange={(e) => setTarget(i, 'grade', e.target.value)} />
                <button onClick={() => set('targets', draft.targets.filter((_, j) => j !== i))}>삭제</button>
              </p>
            ))}
            <button onClick={() => set('targets', [...draft.targets, { department: '', grade: '' }])}>대상 추가</button>
          </div>

          <button onClick={save}>확인했어요, 저장</button>
        </div>
      )}
    </div>
  )
}