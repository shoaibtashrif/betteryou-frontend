export function dateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
}
export function addDays(value: string, days: number): string {
  const date = new Date(value + 'T12:00:00'); date.setDate(date.getDate() + days); return dateKey(date);
}
export function weekDays(value: string): string[] {
  const date = new Date(value + 'T12:00:00');
  const start = addDays(value, -((date.getDay()+6)%7));
  return Array.from({length:7}, (_, i) => addDays(start, i));
}
export function monthDays(value: string, adjacent = false): string[] {
  const date = new Date(value + 'T12:00:00'); date.setDate(1);
  const first = dateKey(date); const count = new Date(date.getFullYear(), date.getMonth()+1, 0).getDate();
  const start = adjacent ? weekDays(first)[0] : first;
  return Array.from({length:adjacent ? 42 : count}, (_, i) => addDays(start,i));
}
export function scheduleHour(value: string): number {
  const match = value.match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/i);
  if (!match) return -1;
  let hour = Number(match[1]); if (match[3]) hour = hour % 12 + (match[3].toUpperCase() === 'PM' ? 12 : 0);
  return hour;
}
