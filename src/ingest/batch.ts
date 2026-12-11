export interface BatchFile {
  id: string
  name: string
  personName: string | null
  personId?: string | null
  confidence: number
}

export interface BatchGroup {
  personName: string
  personId: string | null
  files: BatchFile[]
  highConfidence: boolean
}

export function groupBatchFiles(files: BatchFile[]): BatchGroup[] {
  const groups = new Map<string, { personName: string; personId: string | null; files: BatchFile[] }>()
  for (const file of files) {
    const personName = file.personName?.trim() || 'Uncertain'
    const key = file.personId ? `person:${file.personId}` : `name:${personName}`
    const group = groups.get(key) ?? { personName, personId: file.personId ?? null, files: [] }
    group.files.push(file)
    groups.set(key, group)
  }
  return [...groups.values()].map(({ personName, personId, files: grouped }) => ({
    personName,
    personId,
    files: grouped,
    highConfidence: personId !== null && grouped.every((file) => file.confidence >= 0.8),
  }))
}
