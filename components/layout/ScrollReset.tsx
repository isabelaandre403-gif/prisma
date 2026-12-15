import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

/** Volta ao topo ao trocar de área. */
export function ScrollReset() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}
