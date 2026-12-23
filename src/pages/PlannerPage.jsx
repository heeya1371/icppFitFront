import { useEffect, useRef, useState } from 'react'
import { listMatches, planProgram } from '../api/programs.js'
import { recommendByMessage, recommendByTags } from '../api/recommendations.js'
import Icon from '../Icon.jsx'
import { ErrorBox, Loading, PageHead } from '../ui.jsx'
import ProgramCard, { ExampleBadge } from './ProgramCard.jsx'
import { PARTICIPATION_LABEL, scheduleText, tagsOf } from './programText.js'

const DAY_LABEL = { MONDAY: '월', TUESDAY: '화', WEDNESDAY: '수', THURSDAY: '목', FRIDAY: '금', SATURDAY: '토', SUNDAY: '일' }
const REASON_LABEL = {
  DEADLINE_PASSED: '신청 마감', TARGET_MISMATCH: '대상 아님', TIME_CONFLICT: '시간 겹침', PLANNED_CONFLICT: '신청 예정과 겹침',
}
const EXAMPLES = ['이번 달에 3점 더 필요해. 화요일은 안 돼.', '알바 없는 날 3점']
// 백엔드 TagRequest의 제한과 같다
const MAX_TAGS = 10, MAX_TAG_LENGTH = 20

export default function PlannerPage() {
  const [mode, setMode] = useState('MESSAGE')
  const [matches, setMatches] = useState(null)
  const [error, setError] = useState('')
  const reload = () => listMatches().then(setMatches)

  useEffect(() => {
    let ignore = false
    listMatches()
      .then((list) => { if (!ignore) setMatches(list) })
      .catch((e) => { if (!ignore) setError(e.message) })
    return () => { ignore = true }
  }, [])

  return (
    <>
      <PageHead title="AI 플래너" desc="내 시간표와 점수를 보고 겹치지 않는 비교과 조합을 찾아 드려요.">
        <div className="flex gap-2" role="group" aria-label="추천 방식">
          <button type="button" className="tab" aria-pressed={mode === 'MESSAGE'} onClick={() => setMode('MESSAGE')}>말로 요청</button>
          <button type="button" className="tab" aria-pressed={mode === 'TAG'} onClick={() => setMode('TAG')}>관심 태그</button>
        </div>
      </PageHead>
      {error && <ErrorBox onRetry={() => window.location.reload()}>{error}</ErrorBox>}
      {!matches && !error && <Loading>프로그램을 불러오고 있어요.</Loading>}
      {/* 방식을 바꿔도 입력과 결과가 남도록 숨기기만 한다 */}
      {matches && (
        <>
          <div hidden={mode !== 'MESSAGE'}><Chat matches={matches} onReload={reload} /></div>
          <div hidden={mode !== 'TAG'}><TagPlanner matches={matches} /></div>
        </>
      )}
    </>
  )
}

function Chat({ matches, onReload }) {
  const [message, setMessage] = useState('')
  const [log, setLog] = useState([])   // { id, message, result, error }
  const last = useRef(null)
  const busy = log.length > 0 && !log.at(-1).result && !log.at(-1).error

  // 새 질문을 보내거나 답이 오면 그 대화가 보이게 한다
  useEffect(() => { last.current?.scrollIntoView({ block: 'nearest' }) }, [log])

  async function send() {
    const text = message.trim()
    if (!text || busy) return
    const id = log.length
    setMessage('')
    setLog([...log, { id, message: text }])
    let answer
    try { answer = { result: await recommendByMessage(text) } } catch (e) { answer = { error: e.message } }
    setLog((list) => list.map((x) => (x.id === id ? { ...x, ...answer } : x)))
  }

  return (
    <section className="card flex flex-col" aria-label="AI 플래너 대화">
      <div className="min-h-[300px] space-y-6 p-5 md:p-6" aria-live="polite">
        <Answer>
          <p>필요한 점수와 안 되는 날을 편하게 적어 주세요.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {EXAMPLES.map((x) => <button key={x} type="button" className="tab" onClick={() => setMessage(x)}>{x}</button>)}
          </div>
        </Answer>
        {log.map((x, i) => (
          <div key={x.id} ref={i === log.length - 1 ? last : undefined} className="scroll-mt-20 scroll-mb-44 space-y-4">
            <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-sm bg-brand px-4 py-2.5 whitespace-pre-wrap text-white wrap-anywhere">{x.message}</p>
            <Answer>
              {x.result ? <PlanResult result={x.result} matches={matches} onReload={onReload} />
                : x.error ? <ErrorBox>{x.error}</ErrorBox>
                  : <p className="text-muted">시간표와 점수를 보고 조합을 찾고 있어요. 30초쯤 걸릴 수 있어요.</p>}
            </Answer>
          </div>
        ))}
      </div>
      <form className="sticky bottom-0 rounded-b-2xl border-t border-line bg-white p-4" onSubmit={(e) => { e.preventDefault(); send() }}>
        <div className="flex items-end gap-2">
          <textarea id="pl-message" className="input resize-none" rows={2} maxLength={500} value={message} placeholder={`예: ${EXAMPLES[0]}`}
            aria-label="플래너에게 보낼 말" onChange={(e) => setMessage(e.target.value)}
            onKeyDown={(e) => {
              // 한글 조합 중의 Enter는 글자를 확정하는 키다
              if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing) return
              e.preventDefault()
              send()
            }} />
          <button type="submit" className="btn-primary h-11 shrink-0" disabled={busy || !message.trim()}>보내기</button>
        </div>
        <p className="mt-2 text-[13px] text-muted">Enter로 보내고 Shift+Enter로 줄을 바꿔요. 앞의 대화는 기억하지 않으니 조건을 한 번에 적어 주세요.</p>
      </form>
    </section>
  )
}

function Answer({ children }) {
  return (
    <div className="flex gap-3">
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-soft text-brand"><Icon name="spark" /></span>
      <div className="min-w-0 flex-1 pt-1.5 text-[15px]">{children}</div>
    </div>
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

function PlanResult({ result: r, matches, onReload }) {
  const conditions = conditionTexts(r.conditions)
  const excluded = Object.entries(r.excludedReasons ?? {})
  return (
    <div className="space-y-2">
      {r.steps.length > 0 && <p className="text-[13px] text-muted">{r.steps.join(' → ')}</p>}
      {conditions.length > 0 && <p>이렇게 이해했어요: <b>{conditions.join(', ')}</b></p>}
      <p className="font-semibold">{r.message}</p>
      {r.shortage > 0 && <p>목표까지 {r.shortage}점이 모자라요.</p>}
      {r.relaxSuggestion && <p>제안: {r.relaxSuggestion}</p>}
      {excluded.length > 0 && (
        <p className="text-sm text-muted">참여할 수 없는 이유: {excluded.map(([code, n]) => `${REASON_LABEL[code] ?? code} ${n}건`).join(', ')}</p>
      )}
      {r.plans.map((plan, i) => (
        <PlanCard key={plan.programIds.join('-')} number={i + 1} plan={plan} matches={matches} onReload={onReload} />
      ))}
      {r.alternatives.length > 0 && <CardList items={r.alternatives} />}
    </div>
  )
}

function PlanCard({ number, plan, matches, onReload }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const items = plan.programIds.map((id) => matches.find((m) => m.program.id === id)).filter(Boolean)
  const left = items.filter((m) => !m.participationStatus)
  // 다른 조합을 먼저 등록하면 이 조합이 겹치게 될 수 있다
  const blocked = left.some((m) => m.status === 'UNAVAILABLE')

  async function planAll() {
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
    if (problem) setError(problem.message)
    setBusy(false)
  }

  return (
    <article data-plan className="mt-3 rounded-xl border border-line p-4">
      <h3 className="font-bold">조합 {number} <span className="ml-1 text-brand">{plan.totalScore}점</span></h3>
      <p className="mt-1 text-sm text-muted">{plan.reason}</p>
      <ul className="my-3 space-y-2">
        {items.map(({ program: p, participationStatus }) => (
          <li key={p.id} className="rounded-lg bg-page px-3 py-2">
            <span className="flex flex-wrap items-center gap-2">
              <a className="link" href={`/programs/${p.id}`}>{p.title}</a> <b className="text-sm">{p.score}점</b>
              {p.example && <ExampleBadge />}
              {participationStatus && <span className="badge bg-ink text-white">{PARTICIPATION_LABEL[participationStatus]}</span>}
            </span>
            <span className="text-[13px] text-muted">{scheduleText(p)}</span>
          </li>
        ))}
      </ul>
      {error && <ErrorBox>{error}</ErrorBox>}
      {left.length === 0 ? <p className="text-sm">모두 신청 예정에 넣었어요. <a className="link" href="/score">내 점수</a>에서 뺄 수 있어요.</p>
        : blocked ? <p className="text-sm">지금은 일정이 겹치거나 참여할 수 없는 프로그램이 있어요. 다시 추천받아 주세요.</p>
          : <button type="button" className="btn-primary" disabled={busy} onClick={planAll}>{busy ? '등록 중...' : '신청 예정에 넣기'}</button>}
      <p className="mt-2 text-[13px] text-muted">신청 예정은 실제 학교 프로그램 신청이 아니에요.</p>
    </article>
  )
}

function CardList({ items }) {
  return (
    <ul className="mt-4 grid gap-4 sm:grid-cols-2">
      {items.map(({ note, ...item }) => <li key={item.program.id}><ProgramCard item={item} note={note} /></li>)}
    </ul>
  )
}

const cleanTag = (t) => t.replace(/#/g, '').trim().slice(0, MAX_TAG_LENGTH)

function TagPlanner({ matches }) {
  const [tags, setTags] = useState([])
  const [text, setText] = useState('')
  const [{ busy, error, result }, setState] = useState({ busy: false, error: '', result: null })
  const known = [...new Set(matches.flatMap((m) => tagsOf(m.program)))]

  const merged = (raw) => [...new Set([...tags, ...raw.split(',').map(cleanTag).filter(Boolean)])].slice(0, MAX_TAGS)
  function add(raw) { setTags(merged(raw)); setText('') }
  async function submit(e) {
    e.preventDefault()
    const next = merged(text)   // 추가를 누르지 않고 바로 추천받아도 입력한 태그를 쓴다
    setTags(next); setText('')
    if (next.length === 0) return
    setState({ busy: true, error: '', result: null })
    try {
      setState({ busy: false, error: '', result: await recommendByTags(next) })
    } catch (err) { setState({ busy: false, error: err.message, result: null }) }
  }

  return (
    <>
      <form className="card p-5 md:p-6" onSubmit={submit}>
        <label htmlFor="pl-tag" className="label">관심 있는 주제를 적어 주세요. 등록된 태그와 달라도 비슷한 것을 찾아 드려요.</label>
        <div className="flex gap-2">
          <input id="pl-tag" className="input" value={text} placeholder="예: 인공지능, 취업" onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter' || e.nativeEvent.isComposing || !text.trim()) return
              e.preventDefault()
              add(text)
            }} />
          <button type="button" className="btn shrink-0" disabled={!text.trim() || tags.length >= MAX_TAGS} onClick={() => add(text)}>추가</button>
        </div>
        {tags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="고른 태그">
            {tags.map((t) => (
              <button key={t} type="button" className="tab" aria-pressed="true" aria-label={`${t} 빼기`}
                onClick={() => setTags(tags.filter((x) => x !== t))}>#{t} ×</button>
            ))}
          </div>
        )}
        <div className="my-4 flex flex-wrap gap-2" role="group" aria-label="등록된 태그">
          {known.filter((t) => !tags.includes(t)).map((t) => (
            <button key={t} type="button" className="tab" disabled={tags.length >= MAX_TAGS} onClick={() => setTags([...tags, t])}>#{t}</button>
          ))}
        </div>
        <button type="submit" className="btn-primary" disabled={busy || (tags.length === 0 && !cleanTag(text))}>{busy ? '찾는 중...' : '추천받기'}</button>
      </form>
      <div aria-live="polite" className="mt-5">
        {busy && <Loading>관심 태그에 맞는 프로그램을 찾고 있어요.</Loading>}
        {error && <ErrorBox>{error}</ErrorBox>}
        {result && (
          <section aria-label="추천 결과">
            <p className="text-lg font-bold">{result.message}</p>
            <ul className="mt-1 text-sm text-muted">
              {result.tags.map((t) => (
                <li key={t.input}>{t.input} → {t.tags.length > 0 ? t.tags.map((x) => `#${x}`).join(' ') : '맞는 태그 없음'}</li>
              ))}
            </ul>
            {result.aiFailed && <p className="mt-2 text-sm text-muted">AI 연결이 어려워 글자가 비슷한 태그로만 찾았어요.</p>}
            {result.items.length > 0 && result.excludedCount > 0 && (
              <p className="mt-2 text-sm text-muted">참여할 수 없거나 이미 신청 예정·이수한 {result.excludedCount}건은 뺐어요.</p>
            )}
            <CardList items={result.items.map((i) => ({ ...i.match, note: i.matchedTags.map((t) => `#${t}`).join(' ') }))} />
          </section>
        )}
      </div>
    </>
  )
}
