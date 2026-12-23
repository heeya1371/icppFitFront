import { deadlineText, isClosed, PARTICIPATION_LABEL, scheduleText, STATUS, targetText } from './programText.js'

export function Badges({ item: { program, status, participationStatus } }) {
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

/** 목록과 추천에서 함께 쓰는 카드. note는 추천된 이유가 된 태그다. */
export default function ProgramCard({ item, note }) {
  const p = item.program
  return (
    <a href={`/programs/${p.id}`} className={isClosed(p) ? 'pg-card pg-closed' : 'pg-card'}>
      <Badges item={item} />
      <h3>{p.title}</h3>
      <p>{scheduleText(p)}</p>
      <p>{[p.place, targetText(p)].filter(Boolean).join(' · ')}</p>
      <p>신청 {deadlineText(p)}</p>
      {note && <p className="pg-note">{note}</p>}
      {item.reasons?.length > 0 && <p className="pg-reason">{item.reasons[0].message}
        {item.reasons.length > 1 && ` 외 ${item.reasons.length - 1}건`}</p>}
    </a>
  )
}
