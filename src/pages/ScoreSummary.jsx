/** 목표 대비 진행률 카드 */
export default function ScoreSummary({ score: { targetScore, completedScore, plannedScore, remainingScore } }) {
  // 목표가 0점이면 비율을 낼 수 없으므로 이미 채운 것으로 본다
  const percent = (n) => (targetScore > 0 ? Math.min(100, Math.floor((n / targetScore) * 100)) : 100)
  const done = percent(completedScore)
  const afterPlanned = Math.max(0, remainingScore - plannedScore)

  return (
    <section className="card p-6" aria-label="목표 대비 진행률">
      <div className="flex items-baseline gap-2">
        <span className="text-3xl font-bold text-brand">{completedScore}점</span>
        <span className="text-muted">/ 목표 {targetScore}점</span>
        <span className="ml-auto text-xl font-bold">{done}%</span>
      </div>
      <div className="relative mt-4 h-3 overflow-hidden rounded-full bg-line" role="progressbar" aria-label="이수 진행률"
        aria-valuemin={0} aria-valuemax={100} aria-valuenow={done}>
        <div className="absolute inset-y-0 left-0 bg-brand/35 transition-[width]" style={{ width: `${percent(completedScore + plannedScore)}%` }} />
        <div className="absolute inset-y-0 left-0 bg-brand transition-[width]" style={{ width: `${done}%` }} />
      </div>
      <ul className="mt-3 flex gap-4 text-sm text-muted">
        <li className="flex items-center gap-1.5"><i className="size-2.5 rounded-sm bg-brand" />이수 {completedScore}점</li>
        <li className="flex items-center gap-1.5"><i className="size-2.5 rounded-sm bg-brand/35" />신청 예정 {plannedScore}점</li>
      </ul>
      <p className="mt-3 text-[15px]">
        {remainingScore === 0 ? '목표 점수를 채웠어요.'
          : plannedScore === 0 ? `목표까지 ${remainingScore}점 남았어요.`
            : afterPlanned === 0 ? `목표까지 ${remainingScore}점 남았어요. 신청 예정을 모두 이수하면 목표를 채워요.`
              : `목표까지 ${remainingScore}점 남았어요. 신청 예정을 모두 이수해도 ${afterPlanned}점이 더 필요해요.`}
      </p>
      <p className="mt-2 text-[13px] text-muted">본인 기록용 점수예요. 학교 공식 점수가 아니에요.</p>
    </section>
  )
}
