import { useSyncExternalStore } from 'react'
import { getToken, onTokenChange } from './api/client.js'

const MENU = [['/programs', '비교과 프로그램'], ['/planner', 'AI 플래너'], ['/timetable', '내 시간표'], ['/score', '내 점수']]

/** 모든 화면에 공통으로 붙는 머리말, 메뉴, 꼬리말 */
export default function Layout({ children }) {
  const loggedIn = Boolean(useSyncExternalStore(onTokenChange, getToken))
  const path = window.location.pathname
  return (
    <>
      <header className="site-head">
        <div className="site-top">
          <a href="/programs" className="site-logo"><b>ICPP Fit</b><span>내 시간표에 맞는<br />비교과 프로그램</span></a>
          <div className="site-util">
            {loggedIn ? <a href="/login">내 정보</a> : <><a href="/login">로그인</a><a href="/signup">회원가입</a></>}
          </div>
        </div>
        <nav className="site-nav" aria-label="주요 메뉴">
          <ul>
            {MENU.map(([href, label]) => (
              <li key={href}>
                <a href={href} aria-current={path === href ? 'page' : path.startsWith(`${href}/`) ? 'true' : undefined}>{label}</a>
              </li>
            ))}
          </ul>
        </nav>
      </header>
      <div className="site-body">{children}</div>
      <footer className="site-foot">
        <div>
          <b>ICPP Fit</b>
          <p>학생이 만든 시연용 서비스예요. 학교 공식 시스템이 아니며, 프로그램은 모두 가상 데이터예요.</p>
        </div>
      </footer>
    </>
  )
}
