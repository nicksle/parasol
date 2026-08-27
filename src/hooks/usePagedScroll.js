import { useCallback, useEffect, useRef, useState } from 'react'

/* Tracks which snap-page is on screen and pages with the keyboard.
   The snapping itself is CSS (scroll-snap-type on <html>) — this only
   handles the parts CSS can't: the active index and keyboard paging. */
export function usePagedScroll(count, enabled = true) {
  const pages = useRef([])
  const [current, setCurrent] = useState(0)
  const currentRef = useRef(0)

  const setPage = useCallback((el, i) => { pages.current[i] = el }, [])

  const goTo = useCallback((i) => {
    const n = Math.max(0, Math.min(count - 1, i))
    pages.current[n]?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [count])

  useEffect(() => {
    if (!enabled) return
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return
        const i = pages.current.indexOf(e.target)
        if (i >= 0 && i !== currentRef.current) {
          currentRef.current = i
          setCurrent(i)
        }
      })
    }, { threshold: 0.55 })
    pages.current.forEach((el) => el && io.observe(el))
    return () => io.disconnect()
  }, [count, enabled])

  useEffect(() => {
    if (!enabled) return
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const tag = (e.target.tagName || '').toLowerCase()
      if (tag === 'input' || tag === 'textarea' || e.target.isContentEditable) return
      switch (e.key) {
        case 'ArrowDown': case 'PageDown': case ' ':
          e.preventDefault(); goTo(currentRef.current + 1); break
        case 'ArrowUp': case 'PageUp':
          e.preventDefault(); goTo(currentRef.current - 1); break
        case 'Home': e.preventDefault(); goTo(0); break
        case 'End': e.preventDefault(); goTo(count - 1); break
        default: break
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [goTo, count, enabled])

  return { current, goTo, setPage }
}

/* Fades elements in as their section arrives. */
export function useReveal(active) {
  useEffect(() => {
    if (!active) return
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => e.target.classList.toggle('show', e.isIntersecting))
    }, { threshold: 0.25 })
    document.querySelectorAll('.reveal').forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [active])
}
