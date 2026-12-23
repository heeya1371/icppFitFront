import { request } from './client.js'

/** @returns {Promise<import('./types').BusyTime[]>} */
export const listBusyTimes = () => request('/busy-times')

/** @param {import('./types').BusyTimeRequest} body */
export const addBusyTime = (body) => request('/busy-times', { method: 'POST', body })

/** @param {number} id @param {import('./types').BusyTimeRequest} body */
export const updateBusyTime = (id, body) => request(`/busy-times/${id}`, { method: 'PUT', body })

/** @param {number} id */
export const deleteBusyTime = (id) => request(`/busy-times/${id}`, { method: 'DELETE' })
