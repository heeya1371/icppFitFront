import { useEffect, useState } from 'react'
import { cancelParticipation } from '../api/participations.js'
import { listMatches, planProgram } from '../api/programs.js'
import { Empty, ErrorBox, Loading, PageHead } from '../ui.jsx'
import ProgramCard, { Badges, ProgramInfo } from './ProgramCard.jsx'
import { byDeadline, matchesSearch, STATUS } from './programText.js'

/** 학생의 프로그램 목록과 상세. id가 있으면 상세를 보여준다. */
export default function ProgramsPage({ id = null }) {
  const [items, setItems] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let ignore = false
    listMatches()
      .then((list) => { if (!ignore) setItems(list) })
      .catch((e) => { if (!ignore) setError(e.message) })
    return () => { ignore = true }
  }, [])

  if (error) return <ErrorBox onRetry={() => window.location.reload()}>{error}</ErrorBox>
  if (!items) return <Loading>프로그램을 불러오고 있어요.</Loading>
  if (id === null) return <ProgramList items={items} />
  const item = items.find((m) => m.program.id === id)
  if (!item) return <Empty>프로그램을 찾을 수 없어요. <a className="link" href="/programs">목록으로</a></Empty>
  return <ProgramDetail item={item} onReload={async () => setItems(await listMatches())} />
}

const readQuery = (key) => new URLSearchParams(window.location.search).get(key) ?? ''

function ProgramList({ items }) {
  const [tab, setTab] = useState(() => (Object.hasOwn(STATUS, readQuery('tab')) ? readQuery('tab') : 'ALL'))
  const [search, setSearch] = useState(() => readQuery('q'))

  // 상세에서 뒤로 왔을 때 같은 목록이 열리도록 주소에 남긴다
  function choose(nextTab, nextSearch) {
    setTab(nextTab); setSearch(nextSearch)
    const query = new URLSearchParams()
    if (nextTab !== 'ALL') query.set('tab', nextTab)
    if (nextSearch) query.set('q', nextSearch)
    window.history.replaceState(null, '', query.size > 0 ? `/programs?${query}` : '/programs')
  }

  const found = items.filter((m) => matchesSearch(m.program, search))
  const shown = tab === 'ALL' ? found : found.filter((m) => m.status === tab)

  return (
    <>
      <PageHead title="프로그램 탐색" desc="내 시간표와 학과·학년으로 참여할 수 있는지 알려드려요." />
      <input className="input" type="search" aria-label="프로그램 검색" placeholder="프로그램 이름, 주관, 태그로 검색"
        value={search} onChange={(e) => choose(tab, e.target.value)} />
      <div className="my-4 flex flex-wrap gap-2" role="group" aria-label="판정 결과로 보기">
        {[['ALL', '전체'], ...Object.entries(STATUS).map(([key, s]) => [key, s.label])].map(([key, label]) => (
          <button key={key} type="button" className="tab" aria-pressed={tab === key} onClick={() => choose(key, search)}>
            {label} {key === 'ALL' ? found.length : found.filter((m) => m.status === key).length}
          </button>
        ))}
      </div>
      {items.some((m) => m.program.example) && <p className="mb-4 text-[13px] text-muted">‘예시’ 표시가 있는 프로그램은 실제 공지가 아닌 가상 데이터예요.</p>}
      {shown.length === 0 && <Empty>{items.length === 0 ? '등록된 프로그램이 없어요.' : '조건에 맞는 프로그램이 없어요.'}</Empty>}
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[...shown].sort(byDeadline).map((item) => <li key={item.program.id}><ProgramCard item={item} /></li>)}
      </ul>
    </>
  )
}

function ProgramDetail({ item, onReload }) {
  const { program: p, status, reasons, participationId, participationStatus } = item
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  async function change(send) {
    setBusy(true); setError('')
    try {
      await send()
      await onReload()
    } catch (e) { setError(e.message) } finally { setBusy(false) }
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
    <>
      <a href="/programs" className="link text-sm">← 목록으로</a>
      <article className="card mt-3 p-6 md:p-8">
        <Badges item={item} />
        <h1 className="mt-3 text-2xl font-bold wrap-anywhere">{p.title}</h1>
        <section className={`mt-4 rounded-xl px-4 py-3 text-[15px] ${STATUS[status].color}`} aria-label="내 판정">
          <b>{STATUS[status].detail}</b>
          {reasons.length > 0 && <ul className="mt-1 list-disc pl-5">{reasons.map((r, i) => <li key={i}>{r.message}</li>)}</ul>}
        </section>
        <ProgramInfo program={p} />
        {error && <ErrorBox>{error}</ErrorBox>}
        <div className="mt-6 flex flex-wrap items-center gap-2">
          {!participationStatus && status !== 'UNAVAILABLE' && (
            <button type="button" className="btn-primary" disabled={busy} onClick={() => change(() => planProgram(p.id))}>
              {busy ? '등록 중...' : '신청 예정에 넣기'}
            </button>
          )}
          {participationStatus === 'PLANNED' && (
            <button type="button" className="btn" disabled={busy} onClick={() => change(() => cancelParticipation(participationId))}>
              {busy ? '빼는 중...' : '신청 예정에서 빼기'}
            </button>
          )}
          <button type="button" className="btn" onClick={copyLink}>링크 복사</button>
          <span role="status" className="text-sm text-brand">{copied && '링크를 복사했어요.'}</span>
        </div>
        <p className="mt-3 text-[13px] text-muted">‘신청 예정’은 본인 기록용이며 실제 학교 프로그램 신청이 아니에요. 신청은 공지에 안내된 방법으로 해 주세요.</p>
      </article>
    </>
  )
}
