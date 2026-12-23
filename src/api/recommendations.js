import { request } from './client.js'

/** 문장으로 조건을 주고 조합을 받는다. 최대 30초쯤 걸린다. @returns {Promise<import('./types').Recommendation>} */
export const recommendByMessage = (message) => request('/recommendations', { method: 'POST', body: { message } })

/** 관심 태그로 추천받는다. @param {string[]} tags @returns {Promise<import('./types').TagRecommendation>} */
export const recommendByTags = (tags) => request('/recommendations/tags', { method: 'POST', body: { tags } })
