export interface NewPersonCandidate {
  name: string
  dob?: string
  sex?: 'F' | 'M' | 'X'
  fileIds: string[]
  sharedFileIds?: string[]
  confidence: number
}

const DOB_LABEL = /(?:dob|date of birth|birth date)\s*[:=-]\s*(\d{4}-\d{2}-\d{2}|\d{1,2}[\/.-]\d{1,2}[\/.-]\d{2,4})/i
const SEX_LABEL = /\b(?:sex|gender)\s*[:=-]\s*(male|female|other|m|f|x)\b/i

function normalizeName(name: string): string {
  return name
    .replace(/\b(?:mr|mrs|ms)\.?\s*/gi, '')
    .replace(/^[,;]+|[,;]+$/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim()
}

function normalizeDob(value: string): string | undefined {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value
  const parts = value.split(/[\/.-]/)
  if (parts.length !== 3) return undefined
  const day = Number(parts[0])
  const month = Number(parts[1])
  let year = Number(parts[2])
  if (year < 100) year += year > 69 ? 1900 : 2000
  const date = new Date(Date.UTC(year, month - 1, day))
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return undefined
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

export function findNewPersonCandidates(
  text: string,
  existingNames: string[],
  fileId: string,
): NewPersonCandidate[] {
  const dobMatch = DOB_LABEL.exec(text)
  const sexMatch = SEX_LABEL.exec(text)
  const candidates = new Map<string, NewPersonCandidate>()
  const lineLabel = /^\s*(?:patient|insured(?: members?)?|beneficiary|members?|covered member|policyholder)\s*[:=-]\s*(.+)$/gim
  for (const match of text.matchAll(lineLabel)) {
    const rawName = (match[1] ?? '').split(/\b(?:DOB|date of birth|birth date|sex|gender)\b/i)[0] ?? ''
    const names = rawName.split(/(?:,|;|\band\b)/gi)
      .filter((name) => !/\b(?:doctor|dr)\b/i.test(name))
      .map(normalizeName)
      .filter(Boolean)
    for (const name of names) {
      if (!name || /\bdoctor\b|\bdr\b/i.test(name)) continue
      const key = name.toLowerCase()
      if (existingNames.some((existing) => existing.toLowerCase() === key)) continue
      const sexText = sexMatch?.[1]?.toLowerCase()
      const sex = sexText === 'female' || sexText === 'f' ? 'F'
        : sexText === 'male' || sexText === 'm' ? 'M'
          : sexText === 'other' || sexText === 'x' ? 'X' : undefined
      const candidate = candidates.get(key)
      if (candidate) {
        if (!candidate.fileIds.includes(fileId)) candidate.fileIds.push(fileId)
      } else {
        candidates.set(key, {
          name,
          dob: names.length === 1 && dobMatch ? normalizeDob(dobMatch[1] ?? '') : undefined,
          sex: names.length === 1 ? sex : undefined,
          fileIds: [fileId],
          confidence: 0.9,
        })
      }
    }
  }
  return [...candidates.values()]
}
