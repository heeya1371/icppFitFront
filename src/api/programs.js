import { request } from './client.js'

/** 전체 프로그램. 로그인이 필요 없고 시간표 판정은 들어 있지 않다. @returns {Promise<import('./types').Program[]>} */
export const listPrograms = () => request('/programs', { auth: false })
