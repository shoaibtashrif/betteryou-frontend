export function resolveCanadianTimeZone(profileTimeZone: string): string {
  const candidate = profileTimeZone?.trim();
  if (!candidate) return 'America/Toronto';
  try {
    new Intl.DateTimeFormat('en-CA', { timeZone: candidate }).format();
    return candidate;
  } catch {
    return 'America/Toronto';
  }
}

export function getCanadianGreeting(timeZone: string, date = new Date()): string {
  const hour = Number(new Intl.DateTimeFormat('en-CA', {
    hour: 'numeric',
    hourCycle: 'h23',
    timeZone,
  }).format(date));
  return hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
}

export function formatCanadianTime(timestamp: number, timeZone: string): string {
  return new Date(timestamp).toLocaleTimeString('en-CA', {
    hour: 'numeric', minute: '2-digit', hour12: true, timeZone,
  });
}

export function formatCanadianRecentDate(timestamp: number, timeZone: string): string {
  const date = new Date(timestamp);
  const today = new Date();
  const dayDifference = zonedDayNumber(today, timeZone) - zonedDayNumber(date, timeZone);
  if (dayDifference === 0) return formatCanadianTime(timestamp, timeZone);
  if (dayDifference === 1) return 'Yesterday';
  if (dayDifference > 1 && dayDifference < 7) return `${dayDifference} days ago`;
  return date.toLocaleDateString('en-CA', { month: 'short', day: 'numeric', timeZone });
}

function zonedDayNumber(date: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-CA', {
    year: 'numeric', month: '2-digit', day: '2-digit', timeZone,
  }).formatToParts(date);
  const value = (type: Intl.DateTimeFormatPartTypes) => Number(
    parts.find(part => part.type === type)?.value || 0,
  );
  return Math.floor(Date.UTC(value('year'), value('month') - 1, value('day')) / 86_400_000);
}
