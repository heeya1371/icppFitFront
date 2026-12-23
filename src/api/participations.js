import { request } from './client.js'

/** 목표·이수·예정 점수와 신청 기록. @returns {Promise<import('./types').ScoreSummary>} */
export const getScore = () => request('/participations')

/** @param {number} id @param {'PLANNED' | 'COMPLETED'} status */
export const changeParticipation = (id, status) => request(`/participations/${id}`, { method: 'PATCH', body: { status } })
