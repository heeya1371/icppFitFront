import { request } from './client.js'

/** 전체 프로그램. 로그인이 필요 없고 시간표 판정은 들어 있지 않다. @returns {Promise<import('./types').Program[]>} */
export const listPrograms = () => request('/programs', { auth: false })

/** 로그인한 학생 기준 판정이 붙은 전체 프로그램. @returns {Promise<import('./types').Match[]>} */
export const listMatches = () => request('/programs/matches')

/** 신청 예정으로 등록한다. @param {number} programId */
export const planProgram = (programId) => request('/participations', { method: 'POST', body: { programId } })
