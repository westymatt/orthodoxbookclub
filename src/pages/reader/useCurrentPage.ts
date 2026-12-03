import { useEffect, useRef, type RefObject } from 'react'

/**
 * Reports which page is being read: the [data-page] element crossing a band
 * just above the middle of the viewport. Re-scans when `version` changes
 * (e.g. after the view switches or pages render).
 */
export function useCurrentPage(
  container: RefObject<HTMLElement | null>,
  onPage: (page: number) => void,
  version: unknown,
) {
  const callback = useRef(onPage)
  useEffect(() => {
    callback.current = onPage
  })

  useEffect(() => {
    const root = container.current
    if (!root) return
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) callback.current(Number((e.target as HTMLElement).dataset.page))
        }
      },
      { rootMargin: '-35% 0px -60% 0px' },
    )
    root.querySelectorAll<HTMLElement>('[data-page]').forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [container, version])
}

export function scrollToPage(page: number) {
  document.querySelector(`[data-page="${page}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}
