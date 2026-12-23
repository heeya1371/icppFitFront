import { useEffect, useState } from 'react'
import { listMatches } from '../api/programs.js'
import Icon from '../Icon.jsx'
import { useSession } from '../session.js'
import { Empty, ErrorBox, Loading } from '../ui.jsx'
import useScore from '../useScore.js'
import ProgramCard from './ProgramCard.jsx'
import { byDeadline, isClosed } from './programText.js'
import ScoreSummary from './ScoreSummary.jsx'

/** 지금 신청할 수 있고 시간표·대상이 맞는 것을 마감이 가까운 순으로 고른다. */
const recommend = (matches) => matches
  .filter((m) => ['AVAILABLE', 'OFFICIAL_ATTENDANCE'].includes(m.status) && !m.participationStatus && !isClosed(m.program))
  .sort(byDeadline).slice(0, 3)

export default function DashboardPage() {
  const { me } = useSession()
  const { score, error: scoreError, reload } = useScore()
  const [matches, setMatches] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let ignore = false
    listMatches()
      .then((list) => { if (!ignore) setMatches(list) })
      .catch((e) => { if (!ignore) setError(e.message) })
    return () => { ignore = true }
  }, [])
  const recommended = matches && recommend(matches)

  return (
    <>
      <h1 className="text-2xl font-bold">{me.nickname}님, 안녕하세요!</h1>
      <p className="mt-1 text-[15px] text-muted">오늘도 내 시간표에 맞는 비교과 활동을 찾아봐요.</p>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <section className="flex flex-col items-start rounded-2xl bg-brand p-6 text-white">
          <span className="grid size-10 place-items-center rounded-xl bg-white/15"><Icon name="spark" className="size-6" /></span>
          <h2 className="mt-4 text-xl font-bold">AI 플래너</h2>
          <p className="mt-1 mb-5 text-[15px] text-white/90">필요한 점수와 안 되는 날을 말하면 시간표에 맞는 조합을 찾아 드려요.</p>
          <a href="/planner" className="mt-auto rounded-lg bg-white px-4 py-2 text-sm font-semibold text-brand hover:bg-brand-soft">플래너에게 물어보기</a>
        </section>
        <div>
          {scoreError && <ErrorBox onRetry={reload}>{scoreError}</ErrorBox>}
          {score ? <ScoreSummary score={score} /> : !scoreError && <Loading>점수를 불러오고 있어요.</Loading>}
        </div>
      </div>

      <section className="mt-9">
        <div className="mb-3 flex items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold">추천 프로그램</h2>
            <p className="text-sm text-muted">시간표와 학과·학년에 맞는 것 중 마감이 가까운 순이에요.</p>
          </div>
          <a href="/programs" className="link shrink-0 text-sm">전체 보기</a>
        </div>
        {error && <ErrorBox>{error}</ErrorBox>}
        {!recommended && !error && <Loading>프로그램을 불러오고 있어요.</Loading>}
        {recommended?.length === 0 && <Empty>지금 바로 추천할 프로그램이 없어요.</Empty>}
        {recommended?.length > 0 && (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {recommended.map((m) => <li key={m.program.id}><ProgramCard item={m} /></li>)}
          </ul>
        )}
      </section>
    </>
  )
}
