import { useEffect, useState } from 'react'
import { getToken } from '../api/client.js'
import { listMatches, listPrograms, planProgram } from '../api/programs.js'
import './ProgramsPage.css'

const dateFormat = new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric', weekday: 'short' })
const day = (iso) => dateFormat.format(new Date(iso))
const time = (iso) => iso.slice(11, 16)

function sessionText({ startAt, endAt }) {
  const start = `${day(startAt)} ${time(startAt)}`
  if (!endAt) return `${start} (종료 시각 미정)`
  return startAt.slice(0, 10) === endAt.slice(0, 10) ? `${start}~${time(endAt)}` : `${start} ~ ${day(endAt)} ${time(endAt)}`
}
const sessionsOf = (p) => p.sessions.filter((s) => s.startAt).sort((a, b) => a.startAt.localeCompare(b.startAt))

function scheduleText(p) {
  if (p.scheduleType === 'ALWAYS') return '상시 운영'
  const sessions = sessionsOf(p)
  if (sessions.length === 0) return '일시 미정'
  return sessionText(sessions[0]) + (sessions.length > 1 ? ` 외 ${sessions.length - 1}회` : '')
}

function targetText(p) {
  if (p.targets.length === 0) return '대상 정보 없음'
  return p.targets.map((t) =>
    [t.department, t.grade && `${t.grade}학년`].filter(Boolean).join(' ') || '전체 학생').join(', ')
}

const deadlineText = (p) => (p.applyDeadline ? `${day(p.applyDeadline)} ${time(p.applyDeadline)}까지` : '마감일 정보 없음')
const isClosed = (p) => Boolean(p.applyDeadline) && new Date(p.applyDeadline) < new Date()
const tagsOf = (p) => (p.tags ?? '').split(',').map((t) => t.trim()).filter(Boolean)

/** 신청할 수 있는 것을 마감이 가까운 순으로, 마감된 것은 맨 뒤에 둔다. */
const byDeadline = ({ program: a }, { program: b }) => isClosed(a) - isClosed(b)
  || (a.applyDeadline ?? '9999').localeCompare(b.applyDeadline ?? '9999')

const STATUS = {
  AVAILABLE: { label: '가능', detail: '참여할 수 있어요.' },
  OFFICIAL_ATTENDANCE: { label: '공인출석', detail: '강의와 겹치지만 공인출석으로 참여할 수 있어요.' },
  CHECK: { label: '확인 필요', detail: '공지를 확인해야 해요.' },
  UNAVAILABLE: { label: '불가', detail: '참여할 수 없어요.' },
}
const PARTICIPATION_LABEL = { PLANNED: '신청 예정', COMPLETED: '이수 완료' }

/** 로그인했으면 판정을 붙이고, 아니면 프로그램만 가져온다. */
async function loadItems() {
  if (getToken()) {
    try { return { judged: true, items: await listMatches() } } catch (e) { if (e.status !== 401) throw e }
  }
  return { judged: false, items: (await listPrograms()).map((program) => ({ program })) }
}

/** 프로그램 목록과 상세. id가 있으면 상세를 보여준다. */
export default function ProgramsPage({ id = null }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let ignore = false
    loadItems()
      .then((loaded) => { if (!ignore) setData(loaded) })
      .catch((e) => { if (!ignore) setError(e.message) })
    return () => { ignore = true }
  }, [])

  if (error) {
    return (
      <main className="pg">
        <p role="alert" className="pg-error">{error}</p>
        <button type="button" onClick={() => window.location.reload()}>다시 시도</button>
      </main>
    )
  }
  if (!data) return <main className="pg"><p>프로그램을 불러오고 있어요.</p></main>
  if (id === null) return <ProgramList {...data} />

  const item = data.items.find((m) => m.program.id === id)
  if (!item) {
    return (
      <main className="pg">
        <p role="alert">프로그램을 찾을 수 없어요.</p>
        <a href="/programs">목록으로</a>
      </main>
    )
  }
  return <ProgramDetail item={item} judged={data.judged} onReload={async () => setData(await loadItems())} />
}

function Badges({ item: { program, status, participationStatus } }) {
  return (
    <span className="pg-badges">
      <span className="pg-score">{program.score == null ? '점수 미정' : `${program.score}점`}</span>
      {status && <span className={`pg-${status}`}>{STATUS[status].label}</span>}
      {participationStatus && <span className="pg-mine">{PARTICIPATION_LABEL[participationStatus]}</span>}
      {program.officialAttendance && status !== 'OFFICIAL_ATTENDANCE' && <span className="pg-official">공인출석 인정</span>}
      {isClosed(program) && <span className="pg-closed-badge">신청 마감</span>}
    </span>
  )
}

function ProgramList({ items, judged }) {
  const [tab, setTab] = useState(() => {
    const saved = new URLSearchParams(window.location.search).get('tab')
    return Object.hasOwn(STATUS, saved ?? '') ? saved : 'ALL'
  })
  // 상세에서 뒤로 왔을 때 같은 탭이 열리도록 주소에 남긴다
  function choose(next) {
    setTab(next)
    window.history.replaceState(null, '', next === 'ALL' ? '/programs' : `/programs?tab=${next}`)
  }
  const shown = judged && tab !== 'ALL' ? items.filter((m) => m.status === tab) : items

  return (
    <main className="pg">
      <header className="pg-head">
        <h2>비교과 프로그램</h2>
        <a href="/timetable">내 시간표</a>
        <a href="/login">내 정보</a>
      </header>
      <p className="pg-hint">전체 {items.length}건 · 시연용 가상 데이터예요.</p>
      {judged ? (
        <div className="pg-tabs" role="group" aria-label="판정 결과로 보기">
          {[['ALL', '전체'], ...Object.entries(STATUS).map(([key, s]) => [key, s.label])].map(([key, label]) => (
            <button key={key} type="button" aria-pressed={tab === key} onClick={() => choose(key)}>
              {label} {key === 'ALL' ? items.length : items.filter((m) => m.status === key).length}
            </button>
          ))}
        </div>
      ) : <p><a href="/login?next=/programs">로그인</a>하면 내 시간표와 학과·학년에 맞는지 알려드려요.</p>}
      {shown.length === 0 && <p>{items.length === 0 ? '등록된 프로그램이 없어요.' : '여기에 해당하는 프로그램이 없어요.'}</p>}
      <ul className="pg-list">
        {[...shown].sort(byDeadline).map((item) => {
          const p = item.program
          return (
            <li key={p.id}>
              <a href={`/programs/${p.id}`} className={isClosed(p) ? 'pg-card pg-closed' : 'pg-card'}>
                <Badges item={item} />
                <h3>{p.title}</h3>
                <p>{scheduleText(p)}</p>
                <p>{[p.place, targetText(p)].filter(Boolean).join(' · ')}</p>
                <p>신청 {deadlineText(p)}</p>
                {item.reasons?.length > 0 && <p className="pg-reason">{item.reasons[0].message}
                  {item.reasons.length > 1 && ` 외 ${item.reasons.length - 1}건`}</p>}
              </a>
            </li>
          )
        })}
      </ul>
    </main>
  )
}

function ProgramDetail({ item, judged, onReload }) {
  const { program: p, status, reasons, participationStatus } = item
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const sessions = sessionsOf(p)

  async function plan() {
    // 신청 예정을 취소하는 API가 아직 없어 먼저 확인한다
    if (!window.confirm(`'${p.title}'을(를) 신청 예정에 넣을까요? 넣은 뒤에는 뺄 수 없어요.`)) return
    setBusy(true); setError('')
    try {
      await planProgram(p.id)
      await onReload()
    } catch (e) {
      if (e.status === 401) window.location.assign(`/login?next=/programs/${p.id}`)
      else setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  async function copyLink() {
    const url = `${window.location.origin}/programs/${p.id}`
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
    } catch {
      window.prompt('아래 링크를 복사해 주세요.', url)   // https나 localhost가 아니면 자동 복사가 막힌다
    }
  }

  return (
    <main className="pg">
      <a href="/programs">← 목록으로</a>
      <article className="pg-detail">
        <Badges item={item} />
        <h2>{p.title}</h2>
        {judged ? (
          <section className={`pg-verdict pg-${status}`} aria-label="내 판정">
            <b>{STATUS[status].detail}</b>
            {reasons.length > 0 && <ul>{reasons.map((r, i) => <li key={i}>{r.message}</li>)}</ul>}
          </section>
        ) : <p><a href={`/login?next=/programs/${p.id}`}>로그인</a>하면 내가 참여할 수 있는지 알려드려요.</p>}
        <dl>
          <dt>주관</dt><dd>{p.organizer || '정보 없음'}</dd>
          <dt>일시</dt>
          <dd>{p.scheduleType === 'ALWAYS' || sessions.length === 0 ? scheduleText(p) : (
            <ul>{sessions.map((s, i) => <li key={i}>{sessions.length > 1 && `${i + 1}회차 `}{sessionText(s)}</li>)}</ul>
          )}</dd>
          <dt>장소</dt><dd>{p.place || '정보 없음'}</dd>
          <dt>대상</dt><dd>{targetText(p)}</dd>
          <dt>신청 마감</dt><dd>{deadlineText(p)}</dd>
          {tagsOf(p).length > 0 && <><dt>태그</dt><dd>{tagsOf(p).map((t) => `#${t}`).join(' ')}</dd></>}
        </dl>
        {error && <p role="alert" className="pg-error">{error}</p>}
        <div className="pg-actions">
          {judged && !participationStatus && status !== 'UNAVAILABLE' && (
            <button type="button" className="pg-primary" disabled={busy} onClick={plan}>
              {busy ? '등록 중...' : '신청 예정에 넣기'}
            </button>
          )}
          <button type="button" onClick={copyLink}>링크 복사</button>
          <span role="status">{copied && '링크를 복사했어요.'}</span>
        </div>
        {judged && <small>신청 예정은 본인 기록용이에요. 실제 신청은 공지에 안내된 방법으로 해 주세요.</small>}
      </article>
    </main>
  )
}
