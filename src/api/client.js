const TOKEN_KEY = 'icppfit.token'
const listeners = new Set()

export const getToken = () => localStorage.getItem(TOKEN_KEY)
export const setToken = (token) => { localStorage.setItem(TOKEN_KEY, token); listeners.forEach((f) => f()) }
export const clearToken = () => { localStorage.removeItem(TOKEN_KEY); listeners.forEach((f) => f()) }

/** 로그인 상태가 바뀔 때 부를 함수를 등록한다. 돌려준 함수를 부르면 해제된다. */
export function onTokenChange(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** 백엔드의 {code, message} 오류. 서버에 연결하지 못하면 status는 0이다. */
export class ApiError extends Error {
  constructor(status, code, message) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

/**
 * API 호출. 저장된 토큰이 있으면 Authorization 헤더에 넣는다.
 * body가 문자열이면 text/plain으로, 그 외에는 JSON으로 보낸다.
 * @param {string} path '/api'를 뺀 경로
 * @param {{ method?: string, body?: unknown, auth?: boolean, token?: string }} [options] token은 저장하기 전의 토큰을 써 볼 때만 준다.
 */
export async function request(path, { method = 'GET', body, auth = true, token = auth ? getToken() : null } = {}) {
  const headers = {}
  if (token) headers.Authorization = `Bearer ${token}`
  const isText = typeof body === 'string'
  if (body !== undefined) headers['Content-Type'] = isText ? 'text/plain; charset=utf-8' : 'application/json'

  let res
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers,
      body: body === undefined || isText ? body : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, 'NETWORK', '서버에 연결하지 못했어요.')
  }

  if (res.status === 204) return null
  const data = await res.json().catch(() => null)
  if (!res.ok) {
    // 만료된 토큰만 지운다. 그사이 새로 로그인했다면 새 토큰은 남긴다.
    if (res.status === 401 && token && getToken() === token) clearToken()
    throw new ApiError(res.status, data?.code ?? 'UNKNOWN', data?.message ?? '요청을 처리하지 못했어요.')
  }
  if (data === null) throw new ApiError(res.status, 'BAD_RESPONSE', '서버 응답을 읽지 못했어요.')
  return data
}
