import { useEffect } from 'react'

// Re-fetch when the tab becomes visible again (e.g. after the farmer updated
// an order in another tab), plus a gentle poll while the page is open.
export function useRefreshOnFocus(reload, intervalMs = 15000) {
  useEffect(() => {
    const onFocus = () => document.visibilityState === 'visible' && reload(true)
    window.addEventListener('focus', onFocus)
    document.addEventListener('visibilitychange', onFocus)
    const t = setInterval(onFocus, intervalMs)
    return () => {
      window.removeEventListener('focus', onFocus)
      document.removeEventListener('visibilitychange', onFocus)
      clearInterval(t)
    }
  }, [reload, intervalMs])
}
