export interface CalendarEvent {
  uid: string
  date: string
  title: string
  remindDaysBefore?: number
  repeat?: 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY'
}

const esc = (value: string) =>
  value.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/[,;]/g, (character) => `\\${character}`)

const compact = (date: string) => date.replace(/-/g, '')

export function calendarEvent(event: CalendarEvent): string {
  const alarm = event.remindDaysBefore
    ? `BEGIN:VALARM\nTRIGGER:-P${event.remindDaysBefore}D\nACTION:DISPLAY\nDESCRIPTION:${esc(event.title)}\nEND:VALARM\n`
    : ''
  return [
    'BEGIN:VEVENT',
    `UID:${esc(event.uid)}`,
    `DTSTART;VALUE=DATE:${compact(event.date)}`,
    `SUMMARY:${esc(event.title)}`,
    event.repeat ? `RRULE:FREQ=${event.repeat}` : '',
    alarm.trim(),
    'END:VEVENT',
  ].filter(Boolean).join('\r\n')
}

export function calendarFile(events: CalendarEvent[]): string {
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//FamilyCare//EN',
    ...events.flatMap((event) => calendarEvent(event).split('\r\n')),
    'END:VCALENDAR',
    '',
  ].join('\r\n')
}
