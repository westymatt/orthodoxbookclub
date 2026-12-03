import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Document, Page, pdfjs } from 'react-pdf'
import 'react-pdf/dist/Page/TextLayer.css'
import { useZoom } from '../../lib/preferences'
import { highlight } from '../../lib/search'

// Must be configured in the same module that renders react-pdf components.
pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString()

const MAX_WIDTH = 820
const US_LETTER = 11 / 8.5

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

/**
 * Renders pages [start, end] of a PDF, each only as it nears the viewport.
 * Search terms are highlighted in the selectable text layer.
 */
export function PdfPages({
  url,
  start,
  end,
  terms,
  onRendered,
}: {
  url: string
  start: number
  end: number
  terms: string[]
  /** Called when the page elements are in place (for page tracking). */
  onRendered?: () => void
}) {
  const { zoom } = useZoom()
  const ref = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  const [numPages, setNumPages] = useState<number>()
  const [ratio, setRatio] = useState(US_LETTER)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    setWidth(el.clientWidth)
    const ro = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const renderText = useCallback(
    ({ str }: { str: string }) =>
      highlight(str, terms)
        .map((s) => (s.match ? `<mark>${escapeHtml(s.text)}</mark>` : escapeHtml(s.text)))
        .join(''),
    [terms],
  )

  useEffect(() => {
    if (numPages) onRendered?.()
  }, [numPages, onRendered])

  const pageWidth = Math.round(Math.min(width, MAX_WIDTH) * zoom)
  const last = numPages ? Math.min(end, numPages) : end
  const pages = Array.from({ length: Math.max(0, last - start + 1) }, (_, k) => start + k)

  return (
    <div ref={ref} className="mt-10 w-full">
      {width > 0 && (
        <Document
          file={url}
          onLoadSuccess={async (pdf) => {
            const viewport = (await pdf.getPage(Math.min(start, pdf.numPages))).getViewport({ scale: 1 })
            setRatio(viewport.height / viewport.width)
            setNumPages(pdf.numPages)
          }}
          loading={<Placeholder width={pageWidth} ratio={ratio} />}
          error={<LoadError url={url} page={start} />}
          className="flex flex-col items-center gap-8 overflow-x-auto pb-2"
        >
          {pages.map((n) => (
            <figure key={n} data-page={n} className="flex scroll-mt-32 flex-col items-center gap-2">
              <LazyPage pageNumber={n} width={pageWidth} ratio={ratio} renderText={terms.length ? renderText : undefined} />
              <figcaption className="text-xs text-muted tabular-nums">Page {n}</figcaption>
            </figure>
          ))}
        </Document>
      )}
    </div>
  )
}

function LazyPage({
  pageNumber,
  width,
  ratio,
  renderText,
}: {
  pageNumber: number
  width: number
  ratio: number
  renderText?: (item: { str: string }) => string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el || visible) return
    const io = new IntersectionObserver(([entry]) => entry.isIntersecting && setVisible(true), {
      rootMargin: '1200px 0px',
    })
    io.observe(el)
    return () => io.disconnect()
  }, [visible])

  return (
    <div ref={ref} style={{ minHeight: Math.round(width * ratio) }}>
      {visible ? (
        <Page
          pageNumber={pageNumber}
          width={width}
          className="pdf-page overflow-hidden"
          renderAnnotationLayer={false}
          customTextRenderer={renderText}
          loading={<Placeholder width={width} ratio={ratio} />}
        />
      ) : (
        <Placeholder width={width} ratio={ratio} />
      )}
    </div>
  )
}

function Placeholder({ width, ratio }: { width: number; ratio: number }) {
  return (
    <div
      className="animate-pulse rounded-md bg-surface-2"
      style={{ width, height: Math.round(width * ratio) }}
      role="status"
      aria-label="Loading page"
    />
  )
}

function LoadError({ url, page }: { url: string; page: number }) {
  return (
    <div className="card mx-auto max-w-xl p-8 text-center">
      <p className="font-display text-2xl font-semibold">This text could not be displayed</p>
      <p className="mt-2 text-sm text-muted">
        Try opening the{' '}
        <a href={`${url}#page=${page}`} className="text-wine underline" target="_blank" rel="noreferrer">
          PDF directly
        </a>
        .
      </p>
    </div>
  )
}
