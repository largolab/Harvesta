import { useCallback, useEffect, useRef, useState } from 'react'

// Runs an async loader, tracks loading/error, and lets pages reload or patch data.
export function useAsync(loader, deps = []) {
  const [state, setState] = useState({ data: undefined, loading: true, error: null })
  const alive = useRef(true)
  const run = useCallback(async (silent = false) => {
    if (!silent) setState((s) => ({ ...s, loading: true, error: null }))
    try {
      const data = await loader()
      if (alive.current) setState({ data, loading: false, error: null })
    } catch (e) {
      if (alive.current) setState((s) => ({ ...s, loading: false, error: e.message || 'Something went wrong.' }))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  useEffect(() => {
    alive.current = true
    run()
    return () => { alive.current = false }
  }, [run])
  const setData = (updater) => setState((s) => ({ ...s, data: typeof updater === 'function' ? updater(s.data) : updater }))
  return { ...state, reload: run, setData }
}
