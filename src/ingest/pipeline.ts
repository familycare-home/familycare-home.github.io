import { guessDate, guessPerson, guessType, type Person } from './classify'

export interface IngestResult {
  text: string
  personId: string | null
  personConfidence: number
  date: string | null
  dateConfidence: number
  type: string | null
  typeConfidence: number
  status: 'processing' | 'needs_review'
}

export function classifyIngest(text: string, people: Person[], today: string): IngestResult {
  const person = guessPerson(text, people)
  const date = guessDate(text, today)
  const type = guessType(text)
  return {
    text,
    personId: person.value,
    personConfidence: person.confidence,
    date: date.value,
    dateConfidence: date.confidence,
    type: type.value,
    typeConfidence: type.confidence,
    status: 'needs_review',
  }
}

export async function extractPdfText(data: Uint8Array): Promise<{ text: string; needsOcr: boolean }> {
  const pdfjs = await import('pdfjs-dist')
  pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs'
  const pdf = await pdfjs.getDocument({ data }).promise
  let text = ''
  let needsOcr = false
  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
    const page = await pdf.getPage(pageNumber)
    const content = await page.getTextContent()
    const pageText = content.items.map((item) => 'str' in item ? item.str : '').join(' ')
    text += ` ${pageText}`
    if (pageText.trim().length < 20) needsOcr = true
  }
  return { text: text.trim(), needsOcr }
}
