export function formatRelativeTime(date: Date, locale: string, now = new Date()): string {
  const formatter = new Intl.RelativeTimeFormat(locale, { numeric: 'always' });
  const diffMs = now.getTime() - date.getTime();
  const diffMinutes = Math.floor(diffMs / 60_000);

  if (diffMinutes < 60) {
    return formatter.format(-diffMinutes, 'minute');
  }

  const sameDay = now.toDateString() === date.toDateString();
  if (sameDay) {
    return formatter.format(-Math.floor(diffMs / 3_600_000), 'hour');
  }

  return formatter.format(-Math.floor(diffMs / 86_400_000), 'day');
}

export function formatForumDate(date: Date, locale: string): string {
  const dateLocale = locale.startsWith('en') ? 'en-US' : 'es-ES';
  return new Intl.DateTimeFormat(dateLocale, {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(date);
}
