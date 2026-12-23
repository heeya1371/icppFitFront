import {
  deadlineText, isClosed, PARTICIPATION_LABEL, scheduleText, sessionsOf, sessionText, STATUS, tagsOf, targetText,
} from './programText.js'

export function Badges({ item: { program, status, participationStatus } }) {
  return (
    <span className="flex flex-wrap gap-1.5">
      {status && <span className={`badge ${STATUS[status].color}`}>{STATUS[status].label}</span>}
      <span className="badge bg-brand-soft text-brand">{program.score == null ? '점수 미정' : `${program.score}점`}</span>
      {participationStatus && <span className="badge bg-ink text-white">{PARTICIPATION_LABEL[participationStatus]}</span>}
      {program.officialAttendance && status !== 'OFFICIAL_ATTENDANCE' && <span className="badge border border-brand/30 text-brand">공인출석 인정</span>}
      {isClosed(program) && <span className="badge bg-line text-muted">신청 마감</span>}
      {program.example && <ExampleBadge />}
    </span>
  )
}

/** 시연용 가상 프로그램 표시 */
export const ExampleBadge = () => <span className="badge border border-dashed border-muted/50 text-muted">예시</span>

/** 목록과 추천에서 함께 쓰는 카드. note는 추천된 이유가 된 태그다. */
export default function ProgramCard({ item, note, base = '/programs' }) {
  const p = item.program
  return (
    <a href={`${base}/${p.id}`} data-card className="card block h-full p-5 hover:border-brand">
      <Badges item={item} />
      <h3 className={`mt-3 font-semibold wrap-anywhere ${isClosed(p) ? 'text-muted' : ''}`}>{p.title}</h3>
      <div className="mt-2 space-y-0.5 text-sm text-muted">
        <p>{scheduleText(p)}</p>
        <p>{[p.place, targetText(p)].filter(Boolean).join(' · ')}</p>
        <p>신청 {deadlineText(p)}</p>
      </div>
      {note && <p className="mt-2 text-sm font-medium text-brand">{note}</p>}
      {item.reasons?.length > 0 && (
        <p className="mt-3 border-t border-line pt-3 text-sm">{item.reasons[0].message}
          {item.reasons.length > 1 && ` 외 ${item.reasons.length - 1}건`}</p>
      )}
    </a>
  )
}

/** 상세 화면의 정보 표 */
export function ProgramInfo({ program: p }) {
  const sessions = sessionsOf(p)
  const rows = [
    ['주관', p.organizer || '정보 없음'],
    ['일시', p.scheduleType === 'ALWAYS' || sessions.length === 0 ? scheduleText(p)
      : <ul>{sessions.map((s, i) => <li key={i}>{sessions.length > 1 && `${i + 1}회차 `}{sessionText(s)}</li>)}</ul>],
    ['장소', p.place || '정보 없음'],
    ['대상', targetText(p)],
    ['신청 마감', deadlineText(p)],
    ['공인출석', p.officialAttendance ? '인정' : '인정 안내 없음'],
    tagsOf(p).length > 0 && ['태그', tagsOf(p).map((t) => `#${t}`).join(' ')],
  ].filter(Boolean)
  return (
    <dl className="mt-5 divide-y divide-line border-y border-line text-[15px]">
      {rows.map(([label, value]) => (
        <div key={label} className="flex gap-4 py-3">
          <dt className="w-20 shrink-0 text-muted">{label}</dt>
          <dd className="min-w-0 wrap-anywhere">{value}</dd>
        </div>
      ))}
    </dl>
  )
}
