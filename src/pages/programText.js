const dateFormat = new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric', weekday: 'short' })
const day = (iso) => dateFormat.format(new Date(iso))
const time = (iso) => iso.slice(11, 16)

export function sessionText({ startAt, endAt }) {
  const start = `${day(startAt)} ${time(startAt)}`
  if (!endAt) return `${start} (종료 시각 미정)`
  return startAt.slice(0, 10) === endAt.slice(0, 10) ? `${start}~${time(endAt)}` : `${start} ~ ${day(endAt)} ${time(endAt)}`
}
export const sessionsOf = (p) => p.sessions.filter((s) => s.startAt).sort((a, b) => a.startAt.localeCompare(b.startAt))

export function scheduleText(p) {
  if (p.scheduleType === 'ALWAYS') return '상시 운영'
  const sessions = sessionsOf(p)
  if (sessions.length === 0) return '일시 미정'
  return sessionText(sessions[0]) + (sessions.length > 1 ? ` 외 ${sessions.length - 1}회` : '')
}

export function targetText(p) {
  if (p.targets.length === 0) return '대상 정보 없음'
  return p.targets.map((t) =>
    [t.department, t.grade && `${t.grade}학년`].filter(Boolean).join(' ') || '전체 학생').join(', ')
}

export const deadlineText = (p) => (p.applyDeadline ? `${day(p.applyDeadline)} ${time(p.applyDeadline)}까지` : '마감일 정보 없음')
export const isClosed = (p) => Boolean(p.applyDeadline) && new Date(p.applyDeadline) < new Date()
export const tagsOf = (p) => (p.tags ?? '').split(',').map((t) => t.trim()).filter(Boolean)

const CATEGORIES = {
  job: ['취업', '면접', '진로', '직무', '창업', '경영'],
  tech: ['AI', '코딩', '데이터', '공학'],
  care: ['봉사', '인성', '심리', '상담', '학생복지'],
  global: ['글로벌', '교류'],
}
/** 카드의 색과 아이콘을 고르는 분야. 처음으로 맞는 태그를 따르고, 없으면 study다. */
export function categoryOf(p) {
  for (const tag of tagsOf(p)) {
    const found = Object.keys(CATEGORIES).find((key) => CATEGORIES[key].includes(tag))
    if (found) return found
  }
  return 'study'
}

/** 신청할 수 있는 것을 마감이 가까운 순으로, 마감된 것은 맨 뒤에 둔다. */
export const byDeadline = ({ program: a }, { program: b }) => isClosed(a) - isClosed(b)
  || (a.applyDeadline ?? '9999').localeCompare(b.applyDeadline ?? '9999')

export const STATUS = {
  AVAILABLE: { label: '가능', detail: '참여할 수 있어요.' },
  OFFICIAL_ATTENDANCE: { label: '공인출석', detail: '강의와 겹치지만 공인출석으로 참여할 수 있어요.' },
  CHECK: { label: '확인 필요', detail: '공지를 확인해야 해요.' },
  UNAVAILABLE: { label: '불가', detail: '참여할 수 없어요.' },
}
export const PARTICIPATION_LABEL = { PLANNED: '신청 예정', COMPLETED: '이수 완료' }
