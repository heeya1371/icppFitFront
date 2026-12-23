import { useEffect, useState } from 'react'
import { getToken } from '../api/client.js'
import { cancelParticipation, changeParticipation, getScore } from '../api/participations.js'
import './ProgramsPage.css'
import './ScorePage.css'

export default function ScorePage() {
  const [needLogin, setNeedLogin] = useState(() => !getToken())
  const [score, setScore] = useState(null)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState(null)

  function failed(e) {
    if (e.status === 401) setNeedLogin(true)
    else setError(e.message)
  }

  useEffect(() => {
    if (!getToken()) return
    let ignore = false
    getScore()
      .then((s) => { if (!ignore) setScore(s) })
      .catch((e) => { if (!ignore) failed(e) })
    return () => { ignore = true }
  }, [])

  async function change(item, send) {
    setBusyId(item.id); setError('')
    try {
      await send(item.id)
      setScore(await getScore())
    } catch (e) { failed(e) } finally { setBusyId(null) }
  }

  if (needLogin) {
    return (
      <main className="pg">
        <p role="alert">로그인하면 내 점수를 볼 수 있어요.</p>
        <a href="/login?next=/score">로그인 화면으로</a>
      </main>
    )
  }

  return (
    <main className="pg">
      <header className="pg-head">
        <h2>내 점수</h2>
        <a href="/planner">AI 플래너</a>
        <a href="/programs">프로그램</a>
        <a href="/timetable">내 시간표</a>
        <a href="/login">내 정보</a>
      </header>
      <p className="pg-hint">본인 기록용이에요. 학교에 등록된 실제 점수와 다를 수 있어요.</p>
      {error && <p role="alert" className="pg-error">{error}</p>}
      {!score && !error && <p>점수를 불러오고 있어요.</p>}
      {score && (
        <>
          <Progress score={score} />
          <Records title="신청 예정" items={score.items.filter((i) => i.status === 'PLANNED')} busyId={busyId}
            action="이수 처리" primary onAction={(i) => change(i, (id) => changeParticipation(id, 'COMPLETED'))}
            onRemove={(i) => change(i, cancelParticipation)}
            empty={<>신청 예정인 프로그램이 없어요. <a href="/planner">추천받으러 가기</a></>} />
          <Records title="이수 완료" items={score.items.filter((i) => i.status === 'COMPLETED')} busyId={busyId}
            action="신청 예정으로 되돌리기" onAction={(i) => change(i, (id) => changeParticipation(id, 'PLANNED'))}
            empty="아직 이수한 프로그램이 없어요." />
        </>
      )}
    </main>
  )
}

function Progress({ score: { targetScore, completedScore, plannedScore, remainingScore } }) {
  // 목표가 0점이면 비율을 낼 수 없으므로 이미 채운 것으로 본다
  const percent = (n) => (targetScore > 0 ? Math.min(100, Math.floor((n / targetScore) * 100)) : 100)
  const done = percent(completedScore)
  const withPlanned = percent(completedScore + plannedScore)
  const afterPlanned = Math.max(0, remainingScore - plannedScore)

  return (
    <section className="sc-progress" aria-label="목표 대비 진행률">
      <p className="sc-main"><b>{completedScore}점</b> / 목표 {targetScore}점 <span>{done}%</span></p>
      <div className="sc-bar" role="progressbar" aria-label="이수 진행률" aria-valuemin={0} aria-valuemax={100} aria-valuenow={done}>
        <div className="sc-planned" style={{ width: `${withPlanned}%` }} />
        <div className="sc-done" style={{ width: `${done}%` }} />
      </div>
      <ul className="sc-legend">
        <li><i className="sc-done" />이수 {completedScore}점</li>
        <li><i className="sc-planned" />신청 예정 {plannedScore}점</li>
      </ul>
      <p>
        {remainingScore === 0 ? '목표 점수를 채웠어요.'
          : plannedScore === 0 ? `목표까지 ${remainingScore}점 남았어요.`
            : afterPlanned === 0 ? `목표까지 ${remainingScore}점 남았어요. 신청 예정을 모두 이수하면 목표를 채워요.`
              : `목표까지 ${remainingScore}점 남았어요. 신청 예정을 모두 이수해도 ${afterPlanned}점이 더 필요해요.`}
      </p>
    </section>
  )
}

function Records({ title, items, busyId, action, primary = false, onAction, onRemove, empty }) {
  return (
    <section>
      <h3>{title} {items.length}건</h3>
      {items.length === 0 ? <p className="pg-hint">{empty}</p> : (
        <ul className="sc-list">
          {items.map((i) => (
            <li key={i.id}>
              <a href={`/programs/${i.programId}`}>{i.title}</a>
              <span>{i.score == null ? '점수 미정' : `${i.score}점`}</span>
              <button type="button" className={primary ? 'sc-primary' : undefined} aria-label={`${i.title} ${action}`}
                disabled={busyId !== null} onClick={() => onAction(i)}>{busyId === i.id ? '처리 중...' : action}</button>
              {onRemove && (
                <button type="button" aria-label={`${i.title} 신청 예정에서 빼기`} disabled={busyId !== null}
                  onClick={() => onRemove(i)}>빼기</button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
