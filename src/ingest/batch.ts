export interface BatchFile {
  id: string
  name: string
  personName: string | null
  confidence: number
}

export interface BatchGroup {
  personName: string
  files: BatchFile[]
  highConfidence: boolean
}

export function groupBatchFiles(files: BatchFile[]): BatchGroup[] {
  const groups = new Map<string, BatchFile[]>()
  for (const file of files) {
    const name = file.personName?.trim() || 'Uncertain'
    const bucket = groups.get(name) ?? []
    bucket.push(file)
    groups.set(name, bucket)
  }
  return [...groups.entries()].map(([personName, grouped]) => ({
    personName,
    files: grouped,
    highConfidence: personName !== 'Uncertain' &&
      grouped.every((file) => file.confidence >= 0.8),
  }))
}
