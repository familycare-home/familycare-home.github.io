export function tokenWarningDays(expiryIso: string, todayIso: string): number {
  return Math.ceil((Date.parse(expiryIso) - Date.parse(todayIso)) / 86_400_000)
}

export function tokenNeedsWarning(expiryIso: string, todayIso: string): boolean {
  const days = tokenWarningDays(expiryIso, todayIso)
  return days >= 0 && days <= 30
}
