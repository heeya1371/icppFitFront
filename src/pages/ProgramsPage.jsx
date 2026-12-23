import { useEffect, useState } from 'react'
import Icon from '../Icon.jsx'
import { getToken } from '../api/client.js'
import { cancelParticipation } from '../api/participations.js'
import { listMatches, listPrograms, planProgram } from '../api/programs.js'
import ProgramCard, { Badges } from './ProgramCard.jsx'
import {
  byDeadline, deadlineText, scheduleText, sessionsOf, sessionText, STATUS, tagsOf, targetText,
} from './programText.js'
import './ProgramsPage.css'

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

const QUICK = [['/planner', 'spark', 'AI 플래너'], ['/timetable', 'calendar', '내 시간표'], ['/score', 'chart', '내 점수'], ['/login', 'user', '내 정보']]

function Hero({ judged }) {
  return (
    <div className="pg-hero">
      <section className="pg-banner">
        <div>
          <p>강의, 알바와 겹치지 않게</p>
          <h1>내 시간표에 맞는<br />비교과 프로그램</h1>
          <p>시간표와 학과·학년을 보고 참여할 수 있는지 알려드려요.</p>
        </div>
        <Icon name="calendar" />
      </section>
      <nav className="pg-quick" aria-label="바로가기">
        <ul>
          {QUICK.map(([href, icon, label]) => <li key={href}><a href={href}><Icon name={icon} />{label}</a></li>)}
        </ul>
        {judged ? <a href="/planner">점수 조합 추천받기 ›</a> : <a href="/login?next=/programs">로그인 하기 ›</a>}
      </nav>
    </div>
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
    <main className="pg pg-wide">
      <Hero judged={judged} />
      <header className="pg-title">
        <h2>비교과 프로그램</h2>
        <p className="pg-hint">전체 {items.length}건 · 시연용 가상 데이터예요.</p>
      </header>
      {judged ? (
        <div className="pg-tabs" role="group" aria-label="판정 결과로 보기">
          {[['ALL', '전체'], ...Object.entries(STATUS).map(([key, s]) => [key, s.label])].map(([key, label]) => (
            <button key={key} type="button" aria-pressed={tab === key} onClick={() => choose(key)}>
              {label} {key === 'ALL' ? items.length : items.filter((m) => m.status === key).length}
            </button>
          ))}
        </div>
      ) : <p className="pg-title"><a href="/login?next=/programs">로그인</a>하면 내 시간표와 학과·학년에 맞는지 알려드려요.</p>}
      {shown.length === 0 && <p className="pg-title">{items.length === 0 ? '등록된 프로그램이 없어요.' : '여기에 해당하는 프로그램이 없어요.'}</p>}
      <ul className="pg-list">
        {[...shown].sort(byDeadline).map((item) => <li key={item.program.id}><ProgramCard item={item} /></li>)}
      </ul>
    </main>
  )
}

function ProgramDetail({ item, judged, onReload }) {
  const { program: p, status, reasons, participationId, participationStatus } = item
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const sessions = sessionsOf(p)

  async function change(send) {
    setBusy(true); setError('')
    try {
      await send()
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
            <button type="button" className="primary" disabled={busy} onClick={() => change(() => planProgram(p.id))}>
              {busy ? '등록 중...' : '신청 예정에 넣기'}
            </button>
          )}
          {participationStatus === 'PLANNED' && (
            <button type="button" disabled={busy} onClick={() => change(() => cancelParticipation(participationId))}>
              {busy ? '빼는 중...' : '신청 예정에서 빼기'}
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
