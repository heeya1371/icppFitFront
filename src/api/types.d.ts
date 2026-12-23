// 백엔드 UserController, ApiExceptionHandler의 요청·응답과 맞춘다.

export type Role = 'STUDENT' | 'ADMIN'

/** POST /api/auth/signup 요청. 응답은 Profile이고 토큰은 없다. */
export interface SignupRequest {
  loginId: string
  password: string
  nickname: string
  department: string
  grade: number
  targetScore: number
}

/** PUT /api/me 요청 */
export type ProfileRequest = Omit<SignupRequest, 'loginId' | 'password'>

/** POST /api/auth/login 요청 */
export interface LoginRequest {
  loginId: string
  password: string
}

/** POST /api/auth/login 응답. 사용자 정보는 GET /api/me로 따로 받는다. */
export interface LoginResponse {
  token: string
}

/** GET /api/me, POST /api/auth/signup 응답 (ProfileDto) */
export interface Profile {
  id: number
  loginId: string
  nickname: string
  role: Role
  department: string | null
  grade: number | null
  targetScore: number
}

export type DayOfWeek =
  'MONDAY' | 'TUESDAY' | 'WEDNESDAY' | 'THURSDAY' | 'FRIDAY' | 'SATURDAY' | 'SUNDAY'

/** CLASS 강의, WORK 아르바이트, ETC 개인일정 */
export type BusyType = 'CLASS' | 'WORK' | 'ETC'

/** POST /api/busy-times, PUT /api/busy-times/{id} 요청. 날짜가 null이면 기간 제한이 없다. */
export interface BusyTimeRequest {
  dayOfWeek: DayOfWeek
  startTime: string
  endTime: string
  type: BusyType
  title: string | null
  validFrom: string | null
  validTo: string | null
}

/** GET /api/busy-times 응답 항목. 시각은 HH:mm:ss로 온다. */
export interface BusyTime extends BusyTimeRequest {
  id: number
}

/** GET /api/programs 응답 항목 (ProgramDto). tags는 쉼표로 이어진 문자열이다. */
export interface Program {
  id: number
  title: string
  organizer: string | null
  place: string | null
  score: number | null
  applyDeadline: string | null
  scheduleType: 'FIXED' | 'ALWAYS' | 'UNKNOWN'
  tags: string | null
  officialAttendance: boolean
  /** 시연용 가상 프로그램 */
  example: boolean
  sessions: { startAt: string | null; endAt: string | null }[]
  /** 학과·학년이 null이면 전체, 배열이 비면 대상 정보 없음 */
  targets: { department: string | null; grade: number | null }[]
}

/** OFFICIAL_ATTENDANCE: 강의와 겹치지만 공인출석으로 참여할 수 있다 */
export type MatchStatus = 'AVAILABLE' | 'OFFICIAL_ATTENDANCE' | 'CHECK' | 'UNAVAILABLE'

/** GET /api/programs/matches 응답 항목 (MatchDto). 신청 기록이 없으면 participation 값은 null이다. */
export interface Match {
  program: Program
  status: MatchStatus
  reasons: { code: string; message: string }[]
  participationId: number | null
  participationStatus: 'PLANNED' | 'COMPLETED' | null
}

/** POST /api/recommendations 응답. aiFailed면 alternatives에 마감순 목록이 온다. */
export interface Recommendation {
  conditions: { targetScore: number | null; excludedDays: DayOfWeek[]; tags: string[]; until: string | null } | null
  plans: { programIds: number[]; totalScore: number; reason: string }[]
  steps: string[]
  message: string
  relaxSuggestion: string | null
  shortage: number
  excludedReasons: Record<string, number>
  aiFailed: boolean
  alternatives: Match[]
}

/** POST /api/recommendations/tags 응답. tags는 입력 태그별로 연결된 등록 태그다. */
export interface TagRecommendation {
  tags: { input: string; tags: string[] }[]
  items: { match: Match; matchedTags: string[] }[]
  excludedCount: number
  aiFailed: boolean
  message: string
}

/** GET /api/participations 응답 (ScoreSummary). 학교 기록이 아니라 본인 기록 기준이다. */
export interface ScoreSummary {
  targetScore: number
  completedScore: number
  plannedScore: number
  remainingScore: number
  items: { id: number; programId: number; title: string; score: number | null; status: 'PLANNED' | 'COMPLETED'; example: boolean }[]
}

/** GET /api/admin/programs/{id}/participations 응답 항목 */
export interface Activity {
  id: number
  loginId: string | null
  nickname: string
  department: string | null
  grade: number | null
  status: 'PLANNED' | 'COMPLETED'
}

/** 오류 응답 */
export interface ApiErrorBody {
  code: string
  message: string
}
