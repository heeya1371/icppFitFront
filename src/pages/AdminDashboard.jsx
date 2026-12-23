import { useEffect, useRef, useState } from 'react'
import { changeActivity, listActivities } from '../api/admin.js'
import { listPrograms } from '../api/programs.js'
import { Empty, ErrorBox, Loading, PageHead, Stat } from '../ui.jsx'
import { ExampleBadge } from './ProgramCard.jsx'
import { isClosed, matchesSearch, PARTICIPATION_LABEL, scheduleText } from './programText.js'

export default function AdminDashboard() {
  const [programs, setPrograms] = useState(null)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState(null)
  const panel = useRef(null)

  useEffect(() => {
    let ignore = false
    listPrograms()
      .then((list) => { if (!ignore) setPrograms([...list].sort((a, b) => b.id - a.id)) })
      .catch((e) => { if (!ignore) setError(e.message) })
    return () => { ignore = true }
  }, [])

  function select(p) {
    setSelected(p)
    // 좁은 화면에서는 활동 기록이 목록 아래에 있다
    if (window.matchMedia('(max-width: 1023px)').matches) panel.current.scrollIntoView({ block: 'start' })
  }

  const shown = programs?.filter((p) => matchesSearch(p, search))
  return (
    <>
      <PageHead title="관리자 대시보드" desc="프로그램을 선택하면 학생들의 활동 기록을 볼 수 있어요." />
      {error && <ErrorBox onRetry={() => window.location.reload()}>{error}</ErrorBox>}
      {!programs && !error && <Loading>프로그램을 불러오고 있어요.</Loading>}
      {programs && (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Stat label="전체 프로그램" value={`${programs.length}개`} strong />
            <Stat label="신청 마감 전" value={`${programs.filter((p) => !isClosed(p)).length}개`} />
          </div>
          <div className="mt-6 grid items-start gap-4 lg:grid-cols-2">
            <section className="card p-5">
              <h2 className="text-lg font-bold">프로그램 목록</h2>
              <input className="input mt-3" type="search" aria-label="프로그램 검색" placeholder="이름, 주관, 태그로 검색"
                value={search} onChange={(e) => setSearch(e.target.value)} />
              {shown.length === 0 ? <div className="mt-3"><Empty>{programs.length === 0 ? '등록된 프로그램이 없어요.' : '검색 결과가 없어요.'}</Empty></div> : (
                <ul className="mt-3 max-h-[560px] space-y-1 overflow-y-auto">
                  {shown.map((p) => (
                    <li key={p.id}>
                      <button type="button" aria-pressed={selected?.id === p.id} onClick={() => select(p)}
                        className="w-full rounded-lg border border-transparent px-3 py-2.5 text-left hover:bg-page aria-pressed:border-brand aria-pressed:bg-brand-soft">
                        <span className="flex flex-wrap items-center gap-2 font-medium">{p.title}{p.example && <ExampleBadge />}</span>
                        <span className="text-[13px] text-muted">{scheduleText(p)} · {p.score == null ? '점수 미정' : `${p.score}점`}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
            <section ref={panel} className="card scroll-mt-20 p-5 lg:sticky lg:top-6" aria-label="학생 활동 기록">
              <h2 className="text-lg font-bold">학생 활동 기록</h2>
              {selected ? <Activities key={selected.id} program={selected} />
                : <div className="mt-3"><Empty>왼쪽 목록에서 프로그램을 선택해 주세요.</Empty></div>}
            </section>
          </div>
        </>
      )}
    </>
  )
}

function Activities({ program }) {
  const [items, setItems] = useState(null)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState(null)

  useEffect(() => {
    let ignore = false
    listActivities(program.id)
      .then((list) => { if (!ignore) setItems(list) })
      .catch((e) => { if (!ignore) setError(e.message) })
    return () => { ignore = true }
  }, [program.id])

  async function toggle(item) {
    setBusyId(item.id); setError('')
    try {
      const changed = await changeActivity(item.id, item.status === 'PLANNED' ? 'COMPLETED' : 'PLANNED')
      setItems((list) => list.map((x) => (x.id === changed.id ? changed : x)))
    } catch (e) { setError(e.message) } finally { setBusyId(null) }
  }
  const count = (status) => items.filter((i) => i.status === status).length

  return (
    <>
      <p className="mt-1 text-[15px] text-muted">{program.title}</p>
      {error && <ErrorBox>{error}</ErrorBox>}
      {!items && !error && <Loading>활동 기록을 불러오고 있어요.</Loading>}
      {items?.length === 0 && <div className="mt-3"><Empty>아직 이 프로그램을 등록한 학생이 없어요.</Empty></div>}
      {items?.length > 0 && (
        <>
          <p className="mt-3 text-sm">신청 예정 <b>{count('PLANNED')}명</b> · 이수 완료 <b>{count('COMPLETED')}명</b></p>
          <ul className="mt-2 divide-y divide-line border-t border-line">
            {items.map((i) => (
              <li key={i.id} className="flex flex-wrap items-center gap-3 py-3">
                <span className="min-w-0 flex-[1_1_160px]">
                  <span className="font-medium">{i.nickname}</span>
                  <span className="block text-[13px] text-muted">{[i.loginId, i.department, i.grade && `${i.grade}학년`].filter(Boolean).join(' · ')}</span>
                </span>
                <span className={`badge ${i.status === 'COMPLETED' ? 'bg-brand text-white' : 'bg-brand-soft text-brand'}`}>{PARTICIPATION_LABEL[i.status]}</span>
                <button type="button" className="btn" disabled={busyId !== null} onClick={() => toggle(i)}
                  aria-label={`${i.nickname} ${i.status === 'PLANNED' ? '이수 완료로 변경' : '신청 예정으로 변경'}`}>
                  {busyId === i.id ? '변경 중...' : i.status === 'PLANNED' ? '이수 완료로' : '신청 예정으로'}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  )
}
