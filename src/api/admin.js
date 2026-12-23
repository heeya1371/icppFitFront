import { request } from './client.js'

/** 공지 글을 AI로 분석한다. 저장하지는 않는다. */
export const extractNotice = (text) => request('/admin/programs/extract', { method: 'POST', body: text })

/** id가 있으면 수정, 없으면 등록한다. @returns {Promise<{ id: number }>} */
export const saveProgram = (id, body) =>
  request(id ? `/admin/programs/${id}` : '/admin/programs', { method: id ? 'PUT' : 'POST', body })

/** 신청 예정이거나 이수한 학생이 있으면 409로 거절된다. */
export const deleteProgram = (id) => request(`/admin/programs/${id}`, { method: 'DELETE' })

/** @param {number} programId @returns {Promise<import('./types').Activity[]>} */
export const listActivities = (programId) => request(`/admin/programs/${programId}/participations`)

/** @param {number} id @param {'PLANNED' | 'COMPLETED'} status @returns {Promise<import('./types').Activity>} */
export const changeActivity = (id, status) => request(`/admin/participations/${id}`, { method: 'PATCH', body: { status } })
