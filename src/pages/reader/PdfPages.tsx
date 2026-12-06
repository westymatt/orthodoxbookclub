import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Document, Page, pdfjs } from 'react-pdf'
import 'react-pdf/dist/Page/TextLayer.css'
import { useFitWidth, usePreferences, useZoom } from '../../lib/preferences'
import { highlight } from '../../lib/search'

// Must be configured in the same module that renders react-pdf components.
pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString()

const MAX_WIDTH = 820
const US_LETTER = 11 / 8.5
/** Share of the page width, on each side, that is blank margin. */
export const DEFAULT_MARGIN = 0.08
/** Sharp enough on a phone without rendering needlessly large canvases. */
const MAX_PIXEL_RATIO = 2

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
  margin = DEFAULT_MARGIN,
  onRendered,
}: {
  url: string
  start: number
  end: number
  terms: string[]
  /** Blank margin on each side as a fraction of the page width, cropped when "fit to the text" is on. */
  margin?: number
  /** Called when the page elements are in place (for page tracking). */
  onRendered?: () => void
}) {
  const { zoom } = useZoom()
  const { nightPages } = usePreferences()
  const crop = useFitWidth() ? margin : 0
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

  // The visible width is what fits the screen; cropping the margins means drawing the page wider than that.
  const pageWidth = Math.round(Math.min(width, MAX_WIDTH) * zoom)
  const drawWidth = Math.round(pageWidth / (1 - 2 * crop))
  const last = numPages ? Math.min(end, numPages) : end
  const pages = Array.from({ length: Math.max(0, last - start + 1) }, (_, k) => start + k)

  return (
    <div ref={ref} className={`mt-10 w-full ${nightPages ? 'pdf-night' : ''}`}>
      {width > 0 && (
        <Document
          file={url}
          onLoadSuccess={async (pdf) => {
            const viewport = (await pdf.getPage(Math.min(start, pdf.numPages))).getViewport({ scale: 1 })
            setRatio(viewport.height / viewport.width)
            setNumPages(pdf.numPages)
          }}
          loading={<Placeholder width={pageWidth} height={Math.round(drawWidth * ratio)} />}
          error={<LoadError url={url} page={start} />}
          className="flex flex-col items-center gap-8 overflow-x-auto pb-2"
        >
          {pages.map((n) => (
            <figure key={n} data-page={n} className="flex scroll-mt-32 flex-col items-center gap-2">
              <LazyPage
                pageNumber={n}
                width={pageWidth}
                drawWidth={drawWidth}
                ratio={ratio}
                renderText={terms.length ? renderText : undefined}
              />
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
  drawWidth,
  ratio,
  renderText,
}: {
  pageNumber: number
  /** Width on screen */
  width: number
  /** Width the page is drawn at: wider than `width` when its margins are cropped. */
  drawWidth: number
  ratio: number
  renderText?: (item: { str: string }) => string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)
  const height = Math.round(drawWidth * ratio)
  const cropped = drawWidth > width

  useEffect(() => {
    const el = ref.current
    if (!el || visible) return
    const io = new IntersectionObserver(([entry]) => entry.isIntersecting && setVisible(true), {
      rootMargin: '1600px 0px',
    })
    io.observe(el)
    return () => io.disconnect()
  }, [visible])

  const page = (
    <Page
      pageNumber={pageNumber}
      width={drawWidth}
      devicePixelRatio={Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO)}
      className="pdf-page overflow-hidden"
      renderAnnotationLayer={false}
      customTextRenderer={renderText}
      loading={<Placeholder width={drawWidth} height={height} />}
    />
  )

  return (
    <div ref={ref} style={{ minHeight: height, width }}>
      {!visible ? (
        <Placeholder width={width} height={height} />
      ) : cropped ? (
        // Draw the page wider than the screen and clip the blank sides: the print comes out larger.
        <div className="pdf-cropped" style={{ width, height, overflow: 'hidden' }}>
          <div style={{ width: drawWidth, marginLeft: -Math.round((drawWidth - width) / 2) }}>{page}</div>
        </div>
      ) : (
        page
      )}
    </div>
  )
}

function Placeholder({ width, height }: { width: number; height: number }) {
  return (
    <div
      className="animate-pulse rounded-md bg-surface-2"
      style={{ width, height }}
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
