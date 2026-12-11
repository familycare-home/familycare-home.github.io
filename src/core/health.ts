export interface HealthReading {
  date: string
  value: number
  unit: string
  kind: 'blood_pressure' | 'sugar' | 'weight'
}

export function financialYear(date: string): string {
  const parsed = new Date(date)
  const year = parsed.getUTCFullYear()
  const month = parsed.getUTCMonth() + 1
  const start = month >= 4 ? year : year - 1
  return `${start}-${start + 1}`
}
