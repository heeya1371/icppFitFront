import { request } from './client.js'

/** 목표·이수·예정 점수와 신청 기록. @returns {Promise<import('./types').ScoreSummary>} */
export const getScore = () => request('/participations')

/** @param {number} id @param {'PLANNED' | 'COMPLETED'} status */
export const changeParticipation = (id, status) => request(`/participations/${id}`, { method: 'PATCH', body: { status } })

/** 신청 예정에서 뺀다. 이수 완료한 기록은 409로 거절된다. @param {number} id */
export const cancelParticipation = (id) => request(`/participations/${id}`, { method: 'DELETE' })
