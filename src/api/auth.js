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
export async function login({ loginId, password }) {
  /** @type {import('./types').LoginResponse} */
  const { token } = await request('/auth/login', {
    method: 'POST',
    body: { loginId, password },
    auth: false,
  })
  setToken(token)
}

/** @returns {Promise<import('./types').Profile>} */
export const getMe = () => request('/me')

/** 백엔드에 로그아웃 API가 없어 브라우저의 토큰만 지운다. */
export const logout = clearToken
