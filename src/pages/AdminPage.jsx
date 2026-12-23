import { useState } from 'react'

const v = (x) => x ?? ''
const orNull = (x) => (x === '' || x === undefined ? null : x)
const box = { border: '1px solid #ccc', borderRadius: 8, padding: 12, marginBottom: 12 }
const input = { padding: 6, marginRight: 8 }

export default function AdminPage() {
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

  async function extract() {
    setLoading(true); setMsg(null); setDraft(null)
    try {
      const res = await fetch('/api/admin/programs/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        body: text,
      })
      const data = await res.json()
      if (!res.ok) { setMsg({ error: true, text: data.message }); return }
      setDraft({ ...data, sessions: data.sessions ?? [], targets: data.targets ?? [], warnings: data.warnings ?? [] })
      setTagsText((data.tags ?? []).join(', '))
    } catch {
      setMsg({ error: true, text: '서버에 연결하지 못했어요.' })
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
      const res = await fetch('/api/admin/programs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (!res.ok) { setMsg({ error: true, text: data.message }); return }
      setMsg({ error: false, text: `저장했어요. (ID ${data.id})` })
      setDraft(null); setText('')
    } catch {
      setMsg({ error: true, text: '서버에 연결하지 못했어요.' })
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
               </select></p>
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