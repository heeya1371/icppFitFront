import { useEffect, useState } from 'react'
import { getToken } from '../api/client.js'
import { listMatches, planProgram } from '../api/programs.js'
import { recommendByMessage, recommendByTags } from '../api/recommendations.js'
import ProgramCard from './ProgramCard.jsx'
import { PARTICIPATION_LABEL, scheduleText, tagsOf } from './programText.js'
import './ProgramsPage.css'
import './PlannerPage.css'

const DAY_LABEL = { MONDAY: '월', TUESDAY: '화', WEDNESDAY: '수', THURSDAY: '목', FRIDAY: '금', SATURDAY: '토', SUNDAY: '일' }
const REASON_LABEL = {
  DEADLINE_PASSED: '신청 마감', TARGET_MISMATCH: '대상 아님', TIME_CONFLICT: '시간 겹침', PLANNED_CONFLICT: '신청 예정과 겹침',
}
const EXAMPLES = ['이번 달에 3점 더 필요해. 화요일은 안 돼.', '알바 없는 날 3점']
// 백엔드 TagRequest의 제한과 같다
const MAX_TAGS = 10, MAX_TAG_LENGTH = 20

export default function PlannerPage() {
  const [needLogin, setNeedLogin] = useState(() => !getToken())
  const [mode, setMode] = useState('MESSAGE')
  const [matches, setMatches] = useState(null)
  const [error, setError] = useState('')

  function failed(e) {
    if (e.status === 401) setNeedLogin(true)
    else setError(e.message)
  }
  const reload = () => listMatches().then(setMatches)

  useEffect(() => {
    if (!getToken()) return
    let ignore = false
    listMatches()
      .then((list) => { if (!ignore) setMatches(list) })
      .catch((e) => { if (!ignore) failed(e) })
    return () => { ignore = true }
  }, [])

  if (needLogin) {
    return (
      <main className="pg">
        <p role="alert">로그인하면 추천을 받을 수 있어요.</p>
        <a href="/login?next=/planner">로그인 화면으로</a>
      </main>
    )
  }

  return (
    <main className="pg">
      <header className="pg-head">
        <h2>AI 플래너</h2>
        <a href="/programs">프로그램</a>
        <a href="/timetable">내 시간표</a>
        <a href="/score">내 점수</a>
        <a href="/login">내 정보</a>
      </header>
      <div className="pg-tabs" role="group" aria-label="추천 방식">
        <button type="button" aria-pressed={mode === 'MESSAGE'} onClick={() => setMode('MESSAGE')}>말로 요청</button>
        <button type="button" aria-pressed={mode === 'TAG'} onClick={() => setMode('TAG')}>관심 태그</button>
      </div>
      {error && <p role="alert" className="pg-error">{error}</p>}
      {!matches && !error && <p>프로그램을 불러오고 있어요.</p>}
      {/* 방식을 바꿔도 입력과 결과가 남도록 숨기기만 한다 */}
      {matches && (
        <>
          <div hidden={mode !== 'MESSAGE'}>
            <MessagePlanner matches={matches} onReload={reload} onUnauthorized={() => setNeedLogin(true)} />
          </div>
          <div hidden={mode !== 'TAG'}>
            <TagPlanner matches={matches} onUnauthorized={() => setNeedLogin(true)} />
          </div>
        </>
      )}
    </main>
  )
}

/** 추천 요청 하나의 진행 상태 */
function useAsk(ask, onUnauthorized) {
  const [state, setState] = useState({ busy: false, error: '', result: null })
  async function run(input) {
    setState({ busy: true, error: '', result: null })
    try {
      setState({ busy: false, error: '', result: await ask(input) })
    } catch (e) {
      if (e.status === 401) onUnauthorized()
      setState({ busy: false, error: e.message, result: null })
    }
  }
  return [state, run]
}

function MessagePlanner({ matches, onReload, onUnauthorized }) {
  const [message, setMessage] = useState('')
  const [{ busy, error, result }, ask] = useAsk(recommendByMessage, onUnauthorized)

  return (
    <>
      <form className="pl-form" onSubmit={(e) => { e.preventDefault(); if (message.trim()) ask(message.trim()) }}>
        <label htmlFor="pl-message">필요한 점수와 안 되는 날을 편하게 적어 주세요.</label>
        <textarea id="pl-message" rows={2} maxLength={500} required value={message} placeholder={EXAMPLES[0]}
          onChange={(e) => setMessage(e.target.value)} />
        <div className="pl-chips">
          {EXAMPLES.map((x) => <button key={x} type="button" onClick={() => setMessage(x)}>{x}</button>)}
        </div>
        <button type="submit" className="pl-primary" disabled={busy || !message.trim()}>{busy ? '찾는 중...' : '조합 추천받기'}</button>
      </form>
      <div aria-live="polite">
        {busy && <p>AI가 시간표와 점수를 보고 조합을 찾고 있어요. 30초쯤 걸릴 수 있어요.</p>}
        {error && <p role="alert" className="pg-error">{error}</p>}
        {result && <PlanResult result={result} matches={matches} onReload={onReload} onUnauthorized={onUnauthorized} />}
      </div>
    </>
  )
}

function conditionTexts(c) {
  if (!c) return []
  return [
    c.targetScore != null && `목표 ${c.targetScore}점`,
    c.excludedDays?.length > 0 && `${c.excludedDays.map((d) => DAY_LABEL[d]).join('·')} 제외`,
    c.until && `${c.until}까지`,
    ...(c.tags ?? []).map((t) => `#${t}`),
  ].filter(Boolean)
}

function PlanResult({ result: r, matches, onReload, onUnauthorized }) {
  const conditions = conditionTexts(r.conditions)
  const excluded = Object.entries(r.excludedReasons ?? {})
  return (
    <section aria-label="추천 결과">
      {r.steps.length > 0 && <ol className="pl-steps">{r.steps.map((s, i) => <li key={i}>{s}</li>)}</ol>}
      {conditions.length > 0 && <p>이렇게 이해했어요: <b>{conditions.join(', ')}</b></p>}
      <p className="pl-message">{r.message}</p>
      {r.shortage > 0 && <p>목표까지 {r.shortage}점이 모자라요.</p>}
      {r.relaxSuggestion && <p>제안: {r.relaxSuggestion}</p>}
      {excluded.length > 0 && (
        <p className="pg-hint">참여할 수 없는 이유: {excluded.map(([code, n]) => `${REASON_LABEL[code] ?? code} ${n}건`).join(', ')}</p>
      )}
      {r.plans.map((plan, i) => (
        <PlanCard key={plan.programIds.join('-')} number={i + 1} plan={plan} matches={matches}
          onReload={onReload} onUnauthorized={onUnauthorized} />
      ))}
      {r.alternatives.length > 0 && <CardList items={r.alternatives} />}
    </section>
  )
}

function PlanCard({ number, plan, matches, onReload, onUnauthorized }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const items = plan.programIds.map((id) => matches.find((m) => m.program.id === id)).filter(Boolean)
  const left = items.filter((m) => !m.participationStatus)
  // 다른 조합을 먼저 등록하면 이 조합이 겹치게 될 수 있다
  const blocked = left.some((m) => m.status === 'UNAVAILABLE')

  async function planAll() {
    const titles = left.map((m) => `- ${m.program.title}`).join('\n')
    if (!window.confirm(`신청 예정에 넣을까요? 넣은 뒤에는 뺄 수 없어요.\n${titles}`)) return
    setBusy(true); setError('')
    let problem = null
    try {
      for (const m of left) {
        // 409는 이미 등록된 것이므로 그대로 넘어간다
        await planProgram(m.program.id).catch((e) => { if (e.status !== 409) throw e })
      }
    } catch (e) { problem = e }
    // 일부만 등록됐더라도 남은 것만 보이도록 다시 불러온다
    try { await onReload() } catch (e) { problem ??= e }
    if (problem?.status === 401) onUnauthorized()
    else if (problem) setError(problem.message)
    setBusy(false)
  }

  return (
    <article className="pl-plan">
      <h3>조합 {number} <span>{plan.totalScore}점</span></h3>
      <p>{plan.reason}</p>
      <ul>
        {items.map(({ program: p, participationStatus }) => (
          <li key={p.id}>
            <a href={`/programs/${p.id}`}>{p.title}</a> {p.score}점
            {participationStatus && <b> · {PARTICIPATION_LABEL[participationStatus]}</b>}
            <small>{scheduleText(p)}</small>
          </li>
        ))}
      </ul>
      {error && <p role="alert" className="pg-error">{error}</p>}
      {left.length === 0 ? <p>모두 신청 예정에 넣었어요.</p>
        : blocked ? <p>지금은 일정이 겹치거나 참여할 수 없는 프로그램이 있어요. 다시 추천받아 주세요.</p>
          : <button type="button" className="pl-primary" disabled={busy} onClick={planAll}>{busy ? '등록 중...' : '신청 예정에 넣기'}</button>}
    </article>
  )
}

function CardList({ items }) {
  return (
    <ul className="pg-list">
      {items.map(({ note, ...item }) => <li key={item.program.id}><ProgramCard item={item} note={note} /></li>)}
    </ul>
  )
}

const cleanTag = (t) => t.replace(/#/g, '').trim().slice(0, MAX_TAG_LENGTH)

function TagPlanner({ matches, onUnauthorized }) {
  const [tags, setTags] = useState([])
  const [text, setText] = useState('')
  const [{ busy, error, result }, ask] = useAsk(recommendByTags, onUnauthorized)
  const known = [...new Set(matches.flatMap((m) => tagsOf(m.program)))]

  const merged = (raw) => [...new Set([...tags, ...raw.split(',').map(cleanTag).filter(Boolean)])].slice(0, MAX_TAGS)
  function add(raw) { setTags(merged(raw)); setText('') }
  function submit(e) {
    e.preventDefault()
    const next = merged(text)   // 추가를 누르지 않고 바로 추천받아도 입력한 태그를 쓴다
    setTags(next); setText('')
    if (next.length > 0) ask(next)
  }

  return (
    <>
      <form className="pl-form" onSubmit={submit}>
        <label htmlFor="pl-tag">관심 있는 주제를 적어 주세요. 등록된 태그와 달라도 비슷한 것을 찾아 드려요.</label>
        <div className="pl-row">
          <input id="pl-tag" value={text} placeholder="예: 인공지능, 취업" onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              // 한글 조합 중의 Enter는 글자를 확정하는 키다
              if (e.key !== 'Enter' || e.nativeEvent.isComposing || !text.trim()) return
              e.preventDefault()
              add(text)
            }} />
          <button type="button" disabled={!text.trim() || tags.length >= MAX_TAGS} onClick={() => add(text)}>추가</button>
        </div>
        {tags.length > 0 && (
          <div className="pl-chips" role="group" aria-label="고른 태그">
            {tags.map((t) => (
              <button key={t} type="button" className="pl-on" aria-label={`${t} 빼기`}
                onClick={() => setTags(tags.filter((x) => x !== t))}>#{t} ×</button>
            ))}
          </div>
        )}
        <div className="pl-chips" role="group" aria-label="등록된 태그">
          {known.filter((t) => !tags.includes(t)).map((t) => (
            <button key={t} type="button" disabled={tags.length >= MAX_TAGS} onClick={() => setTags([...tags, t])}>#{t}</button>
          ))}
        </div>
        <button type="submit" className="pl-primary" disabled={busy || (tags.length === 0 && !cleanTag(text))}>
          {busy ? '찾는 중...' : '추천받기'}
        </button>
      </form>
      <div aria-live="polite">
        {busy && <p>관심 태그에 맞는 프로그램을 찾고 있어요.</p>}
        {error && <p role="alert" className="pg-error">{error}</p>}
        {result && (
          <section aria-label="추천 결과">
            <p className="pl-message">{result.message}</p>
            <ul className="pl-links">
              {result.tags.map((t) => (
                <li key={t.input}>{t.input} → {t.tags.length > 0 ? t.tags.map((x) => `#${x}`).join(' ') : '맞는 태그 없음'}</li>
              ))}
            </ul>
            {result.aiFailed && <p className="pg-hint">AI 연결이 어려워 글자가 비슷한 태그로만 찾았어요.</p>}
            {result.items.length > 0 && result.excludedCount > 0 && (
              <p className="pg-hint">참여할 수 없거나 이미 신청 예정·이수한 {result.excludedCount}건은 뺐어요.</p>
            )}
            <CardList items={result.items.map((i) => ({ ...i.match, note: i.matchedTags.map((t) => `#${t}`).join(' ') }))} />
          </section>
        )}
      </div>
    </>
  )
}
