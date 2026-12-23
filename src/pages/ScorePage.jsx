import { useState } from 'react'
import { cancelParticipation, changeParticipation } from '../api/participations.js'
import { Empty, ErrorBox, Loading, PageHead } from '../ui.jsx'
import useScore from '../useScore.js'
import { ExampleBadge } from './ProgramCard.jsx'
import ScoreSummary from './ScoreSummary.jsx'

export default function ScorePage() {
  const { score, error, reload } = useScore()
  const [actionError, setActionError] = useState('')
  const [busyId, setBusyId] = useState(null)

  async function change(item, send) {
    setBusyId(item.id); setActionError('')
    try {
      await send(item.id)
      await reload()
    } catch (e) { setActionError(e.message) } finally { setBusyId(null) }
  }

  return (
    <>
      <PageHead title="내 점수" desc="신청 예정과 이수 기록을 직접 관리해요." />
      {error && <ErrorBox onRetry={reload}>{error}</ErrorBox>}
      {actionError && <ErrorBox>{actionError}</ErrorBox>}
      {!score && !error && <Loading>점수를 불러오고 있어요.</Loading>}
      {score && (
        <>
          <ScoreSummary score={score} />
          <Records title="신청 예정" hint="실제 학교 프로그램 신청이 아니라 내가 하려고 적어 둔 목록이에요."
            items={score.items.filter((i) => i.status === 'PLANNED')} busyId={busyId}
            action="이수 처리" primary onAction={(i) => change(i, (id) => changeParticipation(id, 'COMPLETED'))}
            onRemove={(i) => change(i, cancelParticipation)}
            empty={<>신청 예정인 프로그램이 없어요. <a className="link" href="/planner">추천받으러 가기</a></>} />
          <Records title="이수 기록" items={score.items.filter((i) => i.status === 'COMPLETED')} busyId={busyId}
            action="신청 예정으로 되돌리기" onAction={(i) => change(i, (id) => changeParticipation(id, 'PLANNED'))}
            empty="아직 이수한 프로그램이 없어요." />
        </>
      )}
    </>
  )
}

function Records({ title, hint, items, busyId, action, primary = false, onAction, onRemove, empty }) {
  return (
    <section className="mt-8">
      <h2 className="text-lg font-bold">{title} <span className="text-brand">{items.length}건</span></h2>
      {hint && <p className="text-[13px] text-muted">{hint}</p>}
      {items.length === 0 ? <div className="mt-3"><Empty>{empty}</Empty></div> : (
        <ul className="card mt-3 divide-y divide-line px-5">
          {items.map((i) => (
            <li key={i.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3.5">
              <span className="flex min-w-0 flex-[1_1_220px] flex-wrap items-center gap-2">
                <a href={`/programs/${i.programId}`} className="font-medium wrap-anywhere hover:text-brand hover:underline">{i.title}</a>
                {i.example && <ExampleBadge />}
              </span>
              <span className="text-sm font-semibold text-brand">{i.score == null ? '점수 미정' : `${i.score}점`}</span>
              <button type="button" className={primary ? 'btn-primary' : 'btn'} aria-label={`${i.title} ${action}`}
                disabled={busyId !== null} onClick={() => onAction(i)}>{busyId === i.id ? '처리 중...' : action}</button>
              {onRemove && (
                <button type="button" className="btn" aria-label={`${i.title} 신청 예정에서 빼기`} disabled={busyId !== null}
                  onClick={() => onRemove(i)}>빼기</button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
