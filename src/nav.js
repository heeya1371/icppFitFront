import { useEffect, useSyncExternalStore } from 'react'

const listeners = new Set()
const notify = () => listeners.forEach((f) => f())
function subscribe(f) {
  listeners.add(f)
  window.addEventListener('popstate', f)
  return () => { listeners.delete(f); window.removeEventListener('popstate', f) }
}

export const usePath = () => useSyncExternalStore(subscribe, () => window.location.pathname)

/** 새로고침 없이 화면을 옮긴다. */
export function navigate(url, { replace = false } = {}) {
  window.history[replace ? 'replaceState' : 'pushState'](null, '', url)
  window.scrollTo(0, 0)
  notify()
}

/** 사이트 안의 링크는 새로고침 없이 연다. 새 탭으로 열기 등은 브라우저에 맡긴다. */
export function useLinkNavigation() {
  useEffect(() => {
    function onClick(e) {
      const a = e.target.closest?.('a[href^="/"]')
      if (!a || a.target || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      e.preventDefault()
      navigate(a.getAttribute('href'))
    }
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [])
}

export function Redirect({ to }) {
  useEffect(() => { navigate(to, { replace: true }) }, [to])
  return null
}
