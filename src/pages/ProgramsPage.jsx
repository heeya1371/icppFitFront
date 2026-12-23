import { useEffect, useState } from 'react'
import { listPrograms } from '../api/programs.js'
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
const byDeadline = (a, b) => isClosed(a) - isClosed(b)
  || (a.applyDeadline ?? '9999').localeCompare(b.applyDeadline ?? '9999')

/** 시간표와 비교하지 않은 전체 목록과 상세. id가 있으면 상세를 보여준다. */
export default function ProgramsPage({ id = null }) {
  const [programs, setPrograms] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let ignore = false
    listPrograms()
      .then((list) => { if (!ignore) setPrograms(list) })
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
  if (!programs) return <main className="pg"><p>프로그램을 불러오고 있어요.</p></main>
  if (id === null) return <ProgramList programs={programs} />
  return <ProgramDetail program={programs.find((p) => p.id === id)} />
}

function Badges({ program }) {
  return (
    <span className="pg-badges">
      <span className="pg-score">{program.score == null ? '점수 미정' : `${program.score}점`}</span>
      {program.officialAttendance && <span className="pg-official">공인출석 가능</span>}
      {isClosed(program) && <span className="pg-closed-badge">신청 마감</span>}
    </span>
  )
}

function ProgramList({ programs }) {
  return (
    <main className="pg">
      <header className="pg-head">
        <h2>비교과 프로그램</h2>
        <a href="/timetable">내 시간표</a>
        <a href="/login">내 정보</a>
      </header>
      <p className="pg-hint">전체 {programs.length}건 · 시연용 가상 데이터예요.</p>
      {programs.length === 0 && <p>등록된 프로그램이 없어요.</p>}
      <ul className="pg-list">
        {[...programs].sort(byDeadline).map((p) => (
          <li key={p.id}>
            <a href={`/programs/${p.id}`} className={isClosed(p) ? 'pg-card pg-closed' : 'pg-card'}>
              <Badges program={p} />
              <h3>{p.title}</h3>
              <p>{scheduleText(p)}</p>
              <p>{[p.place, targetText(p)].filter(Boolean).join(' · ')}</p>
              <p>신청 {deadlineText(p)}</p>
            </a>
          </li>
        ))}
      </ul>
    </main>
  )
}

function ProgramDetail({ program: p }) {
  if (!p) {
    return (
      <main className="pg">
        <p role="alert">프로그램을 찾을 수 없어요.</p>
        <a href="/programs">목록으로</a>
      </main>
    )
  }
  const sessions = sessionsOf(p)
  return (
    <main className="pg">
      <a href="/programs">← 목록으로</a>
      <article className="pg-detail">
        <Badges program={p} />
        <h2>{p.title}</h2>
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
      </article>
    </main>
  )
}
