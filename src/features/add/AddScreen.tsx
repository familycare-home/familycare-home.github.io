import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { seal } from '../../core/crypto'
import type { DocumentRecord } from '../../core/types'
import { put } from '../../store/repo'
import { setBlob, addOutbox } from '../../store/db'
import { getVaultKey } from '../../store/session'
import { readDocumentText, sha256File, shrinkImage, validateFile } from '../../ingest/files'
import { guessDate, guessType } from '../../ingest/classify'
import { Button } from '../../ui/Button'

export function AddScreen() {
  const navigate = useNavigate()
  const [files, setFiles] = useState<File[]>([])
  const [message, setMessage] = useState('')
  const [seenHashes, setSeenHashes] = useState<Set<string>>(new Set())

  async function addFiles(next: File[]) {
    const valid: File[] = []
    for (const file of next) {
      const error = await validateFile(file)
      if (error) setMessage(error)
      else {
        const hash = await sha256File(file)
        if (seenHashes.has(hash)) setMessage(`Duplicate file: ${file.name}`)
        else setSeenHashes((current) => new Set(current).add(hash))
        valid.push(await shrinkImage(file))
      }
    }
    setFiles((current) => [...current, ...valid])
  }

  async function save() {
    const key = getVaultKey()
    if (!key) {
      setMessage('Unlock the vault before uploading.')
      return
    }
    try {
      for (const file of files) {
        const id = crypto.randomUUID()
        const sha256 = await sha256File(file)
        const text = await readDocumentText(file)
        const docType = guessType(text).value ?? 'other'
        const date = guessDate(text, new Date().toISOString().slice(0, 10)).value
        const filePath = `data/f/${id}.enc`
        const encrypted = await seal(key, filePath, new Uint8Array(await file.arrayBuffer()))
        await setBlob(filePath, encrypted)
        await addOutbox({
          id: crypto.randomUUID(),
          path: filePath,
          type: 'put',
          data: encrypted,
          createdAt: Date.now(),
        })
        const record: DocumentRecord = {
          id,
          kind: 'document',
          updatedAt: new Date().toISOString(),
          updatedBy: 'device',
          personId: null,
          docType,
          date,
          title: file.name,
          tags: [],
          file: { path: filePath, name: file.name, mime: file.type, size: file.size, sha256 },
          text,
          status: 'needs_review',
        }
        await put(record)
      }
      setFiles([])
      navigate('/new-person')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not save uploaded files.')
    }
  }

  return (
    <section className="mx-auto max-w-xl space-y-4">
      <h1 className="text-2xl font-semibold">Add documents</h1>
      <div
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => { event.preventDefault(); void addFiles([...event.dataTransfer.files]) }}
        className="rounded-xl border border-dashed border-border bg-surface p-8 text-center"
      >
        Drop supported files here
      </div>
      <input
        aria-label="Choose files"
        type="file"
        multiple
        accept=".pdf,.docx,.xlsx,.csv,.txt,.zip,image/jpeg,image/png,image/webp,image/heic"
        onChange={(event) => void addFiles([...(event.target.files ?? [])])}
        className="block w-full"
      />
      <input
        aria-label="Take a photo"
        type="file"
        accept="image/*"
        capture="environment"
        onChange={(event) => void addFiles([...(event.target.files ?? [])])}
        className="block w-full"
      />
      {files.map((file) => <p key={`${file.name}-${file.size}`} className="text-sm">{file.name}</p>)}
      {message && <p role="status">{message}</p>}
      <Button type="button" disabled={files.length === 0} onClick={() => void save()}>Save and review files</Button>
    </section>
  )
}
