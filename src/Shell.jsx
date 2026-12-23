import { useState } from 'react'
import { logout } from './api/auth.js'
import Icon from './Icon.jsx'
import { usePath } from './nav.js'
import { useSession } from './session.js'

const STUDENT_MENU = [
  ['/', 'home', '대시보드'], ['/planner', 'spark', 'AI 플래너'], ['/programs', 'search', '프로그램 탐색'],
  ['/timetable', 'calendar', '내 시간표'], ['/score', 'chart', '내 점수'], ['/me', 'user', '내 정보'],
]
const ADMIN_MENU = [['/admin', 'home', '대시보드'], ['/admin/programs', 'search', '프로그램 탐색'], ['/admin/notices', 'notice', '공지 등록']]

export function Logo({ className = '' }) {
  return (
    <span className={`inline-flex items-center gap-2 text-lg font-bold ${className}`}>
      <span className="grid size-9 place-items-center rounded-xl bg-brand text-white"><Icon name="cap" className="size-[22px]" /></span>
      ICPP Fit
    </span>
  )
}

/** 왼쪽 메뉴와 본문. 좁은 화면에서는 메뉴가 위로 접힌다. */
export default function Shell({ children }) {
  const { me } = useSession()
  const path = usePath()
  const [openAt, setOpenAt] = useState(null)   // 메뉴를 연 주소. 화면을 옮기면 저절로 닫힌다
  const open = openAt === path
  const admin = me.role === 'ADMIN'
  const menu = admin ? ADMIN_MENU : STUDENT_MENU
  const home = menu[0][0]
  const isCurrent = (href) => path === href || (href !== home && path.startsWith(`${href}/`))

  return (
    <div className="min-h-screen md:flex">
      <aside className="sticky top-0 z-20 border-line bg-white max-md:border-b md:flex md:h-screen md:w-60 md:shrink-0 md:flex-col md:border-r">
        <div className="flex items-center justify-between px-4 py-3 md:px-5 md:py-6">
          <a href={home} aria-label="ICPP Fit 대시보드"><Logo /></a>
          <button type="button" className="p-2 md:hidden" aria-label="메뉴" aria-expanded={open}
            onClick={() => setOpenAt(open ? null : path)}><Icon name={open ? 'close' : 'menu'} className="size-6" /></button>
        </div>
        <div className={`${open ? 'flex' : 'hidden'} flex-1 flex-col px-3 pb-4 max-md:max-h-[calc(100vh-61px)] max-md:overflow-y-auto md:flex`}>
          <nav aria-label="주요 메뉴">
            <ul className="space-y-1">
              {menu.map(([href, icon, label]) => (
                <li key={href}>
                  <a href={href} aria-current={isCurrent(href) ? 'page' : undefined} onClick={() => setOpenAt(null)}
                    className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-[15px] font-medium text-muted hover:bg-page aria-[current]:bg-brand-soft aria-[current]:font-semibold aria-[current]:text-brand">
                    <Icon name={icon} />{label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="mt-4 border-t border-line px-3 pt-4 md:mt-auto">
            <p className="truncate text-sm font-semibold">{me.nickname}{admin && <span className="badge ml-2 bg-brand-soft text-brand">관리자</span>}</p>
            {!admin && <p className="truncate text-xs text-muted">{[me.department, me.grade && `${me.grade}학년`].filter(Boolean).join(' · ')}</p>}
            <button type="button" className="mt-3 inline-flex items-center gap-2 text-sm text-muted hover:text-brand" onClick={logout}>
              <Icon name="logout" className="size-4" />로그아웃
            </button>
          </div>
        </div>
      </aside>
      <main className="mx-auto w-full max-w-5xl min-w-0 px-4 py-6 md:px-8 md:py-9">{children}</main>
    </div>
  )
}
