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
  rankingOptIn?: boolean
}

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
  rankingOptIn: boolean
}

/** 오류 응답 */
export interface ApiErrorBody {
  code: string
  message: string
}
