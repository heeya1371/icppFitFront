import { useEffect, useState } from 'react'
import { extractNotice, saveProgram } from '../api/admin.js'
import { listPrograms } from '../api/programs.js'
import { navigate } from '../nav.js'
import { Empty, ErrorBox, Field, Loading, PageHead } from '../ui.jsx'
import { tagsOf } from './programText.js'

const v = (x) => x ?? ''
const orNull = (x) => (x === '' || x === undefined ? null : x)
const AI_TIMEOUT = 30_000
// 백엔드 AdminProgramController의 점수 범위와 같다
const MIN_SCORE = 5, MAX_SCORE = 20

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

/** 공지 등록. id가 있으면 등록된 프로그램을 고친다. */
export default function NoticePage({ id = null }) {
  return id === null ? <NewNotice /> : <EditNotice id={id} />
}

function EditNotice({ id }) {
  const [draft, setDraft] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let ignore = false
    listPrograms()
      .then((list) => {
        if (ignore) return
        const p = list.find((x) => x.id === id)
        if (p) setDraft({ ...p, tags: tagsOf(p), warnings: [] })
        else setError('프로그램을 찾을 수 없어요.')
      })
      .catch((e) => { if (!ignore) setError(e.message) })
    return () => { ignore = true }
  }, [id])

  const back = `/admin/programs/${id}`
  return (
    <>
      <PageHead title="프로그램 수정" />
      {error && <Empty>{error} <a className="link" href="/admin/programs">목록으로</a></Empty>}
      {!draft && !error && <Loading />}
      {draft && <DraftForm initial={draft} onSaved={() => navigate(back)} onCancel={() => navigate(back)} />}
    </>
  )
}

function NewNotice() {
  const [text, setText] = useState('')
  const [draft, setDraft] = useState(null)   // { key, value }. key가 바뀌면 입력폼을 새로 연다
  const [error, setError] = useState('')
  const [savedId, setSavedId] = useState(null)
  const [loading, setLoading] = useState(false)

  const open = (value) => setDraft((d) => ({ key: (d?.key ?? 0) + 1, value }))

  async function extract() {
    setLoading(true); setError(''); setSavedId(null); setDraft(null)
    try {
      const data = await withTimeout(extractNotice(text))
      open({ ...data, sessions: data.sessions ?? [], targets: data.targets ?? [], tags: data.tags ?? [], warnings: data.warnings ?? [] })
    } catch (e) {
      setError(e.message)
      // 로그인·권한 문제가 아니면 AI 없이도 등록할 수 있게 빈 폼을 연다
      if (e.status !== 401 && e.status !== 403) open(emptyDraft())
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <PageHead title="공지 등록" desc="공지 글을 AI로 분석하거나 직접 입력해서 프로그램을 등록해요." />
      <section className="card p-6">
        <Field label="공지 글">
          <textarea className="input" rows={7} value={text} placeholder="공지 글을 붙여 넣으세요" onChange={(e) => setText(e.target.value)} />
        </Field>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className="btn-primary" onClick={extract} disabled={loading || !text.trim()}>
            {loading ? 'AI가 읽는 중...' : 'AI로 분석'}
          </button>
          {!draft && (
            <button type="button" className="btn" disabled={loading}
              onClick={() => { setError(''); setSavedId(null); open(emptyDraft()) }}>직접 입력</button>
          )}
        </div>
      </section>
      {error && <ErrorBox>{error}</ErrorBox>}
      {savedId && (
        <p role="status" className="mt-3 rounded-lg bg-brand-soft px-4 py-2.5 text-sm text-brand">
          등록했어요. <a className="link underline" href={`/admin/programs/${savedId}`}>프로그램 보기</a>
        </p>
      )}
      {draft && (
        <div className="mt-6">
          <DraftForm key={draft.key} initial={draft.value} sourceText={text} onCancel={() => setDraft(null)}
            onSaved={(newId) => { setDraft(null); setText(''); setError(''); setSavedId(newId) }} />
        </div>
      )}
    </>
  )
}

function DraftForm({ initial, sourceText = null, onSaved, onCancel }) {
  const { id = null } = initial
  const [draft, setDraft] = useState(initial)
  const [tagsText, setTagsText] = useState(initial.tags.join(', '))
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const set = (k, val) => setDraft({ ...draft, [k]: val })
  const setSession = (i, k, val) => set('sessions', draft.sessions.map((s, j) => (j === i ? { ...s, [k]: val } : s)))
  const setTarget = (i, k, val) => set('targets', draft.targets.map((t, j) => (j === i ? { ...t, [k]: val } : t)))

  const outOfRange = draft.score != null && (draft.score < MIN_SCORE || draft.score > MAX_SCORE)
  // 범위를 정하기 전에 등록한 점수는 그대로 두면 저장할 수 있다
  const keepsOldScore = id !== null && draft.score === initial.score
  const badScore = outOfRange && !keepsOldScore

  async function save(e) {
    e.preventDefault()
    if (badScore) { setError(`점수는 ${MIN_SCORE}~${MAX_SCORE}점으로 입력해 주세요.`); return }
    setBusy(true); setError('')
    const { title, organizer, place, score, scheduleType, officialAttendance } = draft
    try {
      const saved = await saveProgram(id, {
        draft: {
          title, organizer, place, score, scheduleType, officialAttendance,
          applyDeadline: orNull(draft.applyDeadline),
          tags: tagsText.split(',').map((t) => t.trim()).filter(Boolean),
          sessions: draft.sessions.map((s) => ({ startAt: orNull(s.startAt), endAt: orNull(s.endAt) })),
          targets: draft.targets.map((t) => ({
            department: orNull(t.department),
            grade: t.grade === '' || t.grade == null ? null : Number(t.grade),
          })),
        },
        sourceText: id ? null : sourceText,   // 고칠 때는 처음 등록한 원문을 그대로 둔다
      })
      onSaved(saved.id)
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <form onSubmit={save} className="card p-6" aria-label={id ? '프로그램 수정' : '새 프로그램'}>
      {!id && <h2 className="mb-4 text-lg font-bold">새 프로그램</h2>}
      {draft.warnings.length > 0 && (
        <div className="mb-5 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <b>확인이 필요해요</b>
          <ul className="mt-1 list-disc pl-5">{draft.warnings.map((w, i) => <li key={i}>{w}</li>)}</ul>
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="제목" className="sm:col-span-2">
          <input className="input" name="title" required value={v(draft.title)} onChange={(e) => set('title', e.target.value)} />
        </Field>
        <Field label="주관"><input className="input" value={v(draft.organizer)} onChange={(e) => set('organizer', e.target.value)} /></Field>
        <Field label="장소"><input className="input" value={v(draft.place)} onChange={(e) => set('place', e.target.value)} /></Field>
        <div>
          <Field label="점수">
            <input className="input" name="score" type="number" step={1} value={v(draft.score)} aria-describedby="score-hint"
              onChange={(e) => set('score', e.target.value === '' ? null : Number(e.target.value))} />
          </Field>
          <p id="score-hint" className={`mt-1 text-[13px] ${badScore ? 'text-danger' : 'text-muted'}`}>
            {outOfRange && keepsOldScore ? `예전에 등록한 점수예요. 바꾸려면 ${MIN_SCORE}~${MAX_SCORE}점으로 입력해 주세요.`
              : `${MIN_SCORE}~${MAX_SCORE}점. 비워 두면 점수 미정이에요.`}
          </p>
        </div>
        <Field label="신청 마감">
          <input className="input" name="applyDeadline" type="datetime-local" value={v(draft.applyDeadline)} onChange={(e) => set('applyDeadline', e.target.value)} />
        </Field>
        <Field label="일정 유형">
          <select className="input" value={v(draft.scheduleType) || 'UNKNOWN'} onChange={(e) => set('scheduleType', e.target.value)}>
            <option value="FIXED">정해진 일시</option>
            <option value="ALWAYS">상시</option>
            <option value="UNKNOWN">일시 불명</option>
          </select>
        </Field>
        <Field label="태그"><input className="input" value={tagsText} placeholder="쉼표로 구분" onChange={(e) => setTagsText(e.target.value)} /></Field>
        <label className="flex items-center gap-2 text-[15px] sm:col-span-2">
          <input type="checkbox" className="size-4 accent-brand" checked={draft.officialAttendance ?? false}
            onChange={(e) => set('officialAttendance', e.target.checked)} /> 공인출석 가능
        </label>
      </div>

      <fieldset className="mt-6 border-t border-line pt-5">
        <legend className="sr-only">회차</legend>
        <p className="label">회차</p>
        {draft.sessions.map((s, i) => (
          <div key={i} className="mb-2 flex flex-wrap items-center gap-2">
            <input className="input flex-[1_1_190px]" type="datetime-local" aria-label={`${i + 1}회차 시작`} data-session="start" value={v(s.startAt)} onChange={(e) => setSession(i, 'startAt', e.target.value)} />
            ~
            <input className="input flex-[1_1_190px]" type="datetime-local" aria-label={`${i + 1}회차 종료`} data-session="end" value={v(s.endAt)} onChange={(e) => setSession(i, 'endAt', e.target.value)} />
            <button type="button" className="btn" aria-label={`${i + 1}회차 삭제`} onClick={() => set('sessions', draft.sessions.filter((_, j) => j !== i))}>삭제</button>
          </div>
        ))}
        <button type="button" className="btn" onClick={() => set('sessions', [...draft.sessions, { startAt: '', endAt: '' }])}>+ 회차 추가</button>
      </fieldset>

      <fieldset className="mt-6 border-t border-line pt-5">
        <legend className="sr-only">대상</legend>
        <p className="label">대상 <span className="font-normal text-muted">학과·학년을 비우면 전체, 항목이 없으면 ‘확인 필요’로 판정해요.</span></p>
        {draft.targets.map((t, i) => (
          <div key={i} className="mb-2 flex flex-wrap items-center gap-2">
            <input className="input flex-[2_1_180px]" aria-label={`대상 ${i + 1} 학과`} placeholder="학과 (전체)" value={v(t.department)} onChange={(e) => setTarget(i, 'department', e.target.value)} />
            <input className="input flex-[1_1_100px]" type="number" min={1} max={4} aria-label={`대상 ${i + 1} 학년`} placeholder="학년 (전체)" value={v(t.grade)} onChange={(e) => setTarget(i, 'grade', e.target.value)} />
            <button type="button" className="btn" aria-label={`대상 ${i + 1} 삭제`} onClick={() => set('targets', draft.targets.filter((_, j) => j !== i))}>삭제</button>
          </div>
        ))}
        <button type="button" className="btn" onClick={() => set('targets', [...draft.targets, { department: '', grade: '' }])}>+ 대상 추가</button>
      </fieldset>

      {error && <ErrorBox>{error}</ErrorBox>}
      <div className="mt-6 flex gap-2">
        <button type="submit" className="btn-primary" disabled={busy}>{busy ? '저장 중...' : id ? '수정 저장' : '확인했어요, 등록'}</button>
        <button type="button" className="btn" disabled={busy} onClick={onCancel}>취소</button>
      </div>
    </form>
  )
}
