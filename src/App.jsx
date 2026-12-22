import { useEffect, useState } from 'react'

export default function App() {
  const [status, setStatus] = useState('확인 중')

  useEffect(() => {
    fetch('/api/health')
      .then((res) => {
        if (!res.ok) throw new Error()
        return res.json()
      })
      .then((data) => setStatus(data.status))
      .catch(() => setStatus('연결 실패'))
  }, [])

  return <h1>ICPP Fit 서버: {status}</h1>
}