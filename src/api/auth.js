import { clearToken, request, setToken } from './client.js'

/**
 * 회원가입. 로그인은 따로 해야 한다.
 * @param {import('./types').SignupRequest} body
 * @returns {Promise<import('./types').Profile>}
 */
export const signup = (body) => request('/auth/signup', { method: 'POST', body, auth: false })

/**
 * 로그인하고 토큰을 저장한다.
 * @param {import('./types').LoginRequest} credentials
 * @returns {Promise<void>}
 */
export async function login(credentials) {
  setToken(await issueToken(credentials))
}

/**
 * 관리자 로그인. 관리자가 아니면 로그인하지 않고 오류를 던진다.
 * @param {import('./types').LoginRequest} credentials
 * @returns {Promise<void>}
 */
export async function loginAdmin(credentials) {
  const token = await issueToken(credentials)
  const me = await request('/me', { token })
  if (me.role !== 'ADMIN') throw new Error('관리자 계정이 아니에요. 학생은 학생 로그인을 이용해 주세요.')
  setToken(token)
}

/** @returns {Promise<string>} */
async function issueToken({ loginId, password }) {
  /** @type {import('./types').LoginResponse} */
  const { token } = await request('/auth/login', { method: 'POST', body: { loginId, password }, auth: false })
  return token
}

/** @returns {Promise<import('./types').Profile>} */
export const getMe = () => request('/me')

/** @param {import('./types').ProfileRequest} body @returns {Promise<import('./types').Profile>} */
export const updateMe = (body) => request('/me', { method: 'PUT', body })

/** 백엔드에 로그아웃 API가 없어 브라우저의 토큰만 지운다. */
export const logout = clearToken
