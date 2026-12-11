import { useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { open } from '../../core/crypto'
import { estimateStorage, getBlob, setBlob } from '../../store/db'
import { getVaultKey } from '../../store/session'

export function DocumentViewer() {
  const { path = '' } = useParams()
  const [url, setUrl] = useState<string>()
  const [mime, setMime] = useState('application/pdf')
  const [storage, setStorage] = useState({ usage: 0, quota: 0 })
  const pdfContainer = useRef<HTMLDivElement>(null)

  useEffect(() => {
    void estimateStorage().then(setStorage)
  }, [])

  useEffect(() => {
    let revoked = false
    let objectUrl: string | undefined
    void (async () => {
      const decodedPath = decodeURIComponent(path)
      const encrypted = await getBlob(decodedPath)
      if (!encrypted) return
      const key = getVaultKey()
      if (!key) return
      const plain = await open(key, decodedPath, new Uint8Array(encrypted))
      const lower = decodedPath.toLowerCase()
      const nextMime = /\.(png|jpe?g|webp)$/i.test(lower) ? 'image/' : 'application/pdf'
      setMime(nextMime === 'image/' ? 'image/jpeg' : 'application/pdf')
      const blob = new Blob([plain], { type: nextMime === 'image/' ? 'image/jpeg' : 'application/pdf' })
      objectUrl = URL.createObjectURL(blob)
      if (!revoked) setUrl(objectUrl)
      await setBlob(decodedPath, encrypted)
    })()
    return () => {
      revoked = true
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [path])

  useEffect(() => {
    if (!url || mime !== 'application/pdf' || !pdfContainer.current) return
    let cancelled = false
    void (async () => {
      const pdfjs = await import('pdfjs-dist')
      pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs'
      const pdf = await pdfjs.getDocument({ url }).promise
      for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
        if (cancelled) return
        const page = await pdf.getPage(pageNumber)
        const viewport = page.getViewport({ scale: 1.25 })
        const canvas = document.createElement('canvas')
        canvas.width = viewport.width
        canvas.height = viewport.height
        pdfContainer.current?.appendChild(canvas)
        await page.render({ canvas, canvasContext: canvas.getContext('2d')!, viewport }).promise
      }
    })()
    return () => { cancelled = true }
  }, [url, mime])

  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-semibold">Document viewer</h1>
      <p className="text-sm text-muted">
        Cached storage: {Math.round(storage.usage / 1024 / 1024)} MB
        {storage.usage >= 800 * 1024 * 1024 && ' — Storage is near 800 MB.'}
      </p>
      {url ? (
        mime.startsWith('image/') ? <img src={url} className="max-h-[70vh] w-full object-contain" alt="Uploaded document" /> :
          <div ref={pdfContainer} className="space-y-4 overflow-auto" />
      ) : <p className="text-muted">Document could not be opened.</p>}
    </section>
  )
}
