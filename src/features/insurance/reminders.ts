import { daysUntil, type PolicyRecord } from '../../core/types'
import { calendarFile } from '../../core/ics'

export interface PolicyReminder {
  policyId: string
  insurer: string
  planName: string
  kind: 'Renewal' | 'Premium'
  date: string
}

export function getPolicyReminders(
  policies: PolicyRecord[],
  today: string,
  withinDays = 45,
): PolicyReminder[] {
  const reminders: PolicyReminder[] = []
  for (const policy of policies) {
    const dates: { kind: PolicyReminder['kind']; date?: string }[] = [
      { kind: 'Renewal', date: policy.endDate },
      { kind: 'Premium', date: policy.premiumDueDate },
    ]
    for (const { kind, date } of dates) {
      if (!date) continue
      const remaining = daysUntil(date, today)
      if (remaining >= 0 && remaining <= withinDays) {
        reminders.push({
          policyId: policy.id,
          insurer: policy.insurer,
          planName: policy.planName,
          kind,
          date,
        })
      }
    }
  }
  return reminders.sort((a, b) => a.date.localeCompare(b.date) || a.kind.localeCompare(b.kind))
}

export function policyReminderCalendar(
  reminders: PolicyReminder[],
  today = new Date().toISOString().slice(0, 10),
): string {
  return calendarFile(reminders.map((reminder) => {
    const remaining = daysUntil(reminder.date, today)
    return {
      uid: `${reminder.policyId}-${reminder.kind.toLowerCase()}`,
      date: reminder.date,
      title: reminder.kind === 'Renewal' ? 'Policy renewal reminder' : 'Premium payment reminder',
      remindDaysBefore: remaining > 0 ? Math.min(30, remaining) : undefined,
    }
  }))
}
