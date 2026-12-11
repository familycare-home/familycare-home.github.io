export interface CalendarEvent {
  uid: string
  date: string
  title: string
  remindDaysBefore?: number
  repeat?: 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY'
}

export function escapeCalendarText(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/[,;]/g, (character) => `\\${character}`)
}

export function createCalendar(events: CalendarEvent[]): string {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//FamilyCare//EN']
  for (const event of events) {
    lines.push('BEGIN:VEVENT')
    lines.push(`UID:${escapeCalendarText(event.uid)}`)
    lines.push(`DTSTART;VALUE=DATE:${event.date.replace(/-/g, '')}`)
    lines.push(`SUMMARY:${escapeCalendarText(event.title)}`)
    if (event.remindDaysBefore) lines.push(`TRIGGER:-P${event.remindDaysBefore}D`)
    if (event.repeat) lines.push(`RRULE:FREQ=${event.repeat}`)
    lines.push('END:VEVENT')
  }
  lines.push('END:VCALENDAR', '')
  return lines.join('\r\n')
}
