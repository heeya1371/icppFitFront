import { useCallback, useEffect, useRef, useState } from 'react'
import { getScore } from './api/participations.js'

const REFRESH = 10_000

/** 내 점수. 화면을 보고 있는 동안 10초마다 다시 조회한다. */
export default function useScore() {
  const [score, setScore] = useState(null)
  const [error, setError] = useState('')
  const latest = useRef(0)

  // 요청이 겹치면 마지막에 보낸 것만 쓴다. 늦게 온 예전 점수가 새 점수를 덮지 않는다.
  const reload = useCallback(async () => {
    const mine = ++latest.current
    try {
      const next = await getScore()
      if (mine === latest.current) { setScore(next); setError('') }
    } catch (e) {
      if (mine === latest.current) setError(e.message)
    }
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    reload()
    const timer = setInterval(() => { if (!document.hidden) reload() }, REFRESH)
    return () => clearInterval(timer)
  }, [reload])

  return { score, error, reload }
}
