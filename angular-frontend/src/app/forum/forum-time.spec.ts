import { describe, expect, it } from 'vitest';
import { formatForumDate, formatRelativeTime } from './forum-time';

describe('forum time formatting', () => {
  const now = new Date('2026-11-22T10:30:00');

  it('formats minute, hour, and day differences in English', () => {
    expect(formatRelativeTime(new Date('2026-11-22T10:00:00'), 'en', now))
      .toBe('30 minutes ago');
    expect(formatRelativeTime(new Date('2026-11-22T07:30:00'), 'en', now))
      .toBe('3 hours ago');
    expect(formatRelativeTime(new Date('2026-11-21T10:30:00'), 'en', now))
      .toBe('1 day ago');
  });

  it('formats minute, hour, and day differences in Spanish', () => {
    expect(formatRelativeTime(new Date('2026-11-22T10:00:00'), 'es', now))
      .toBe('hace 30 minutos');
    expect(formatRelativeTime(new Date('2026-11-22T07:30:00'), 'es', now))
      .toBe('hace 3 horas');
    expect(formatRelativeTime(new Date('2026-11-21T10:30:00'), 'es', now))
      .toBe('hace 1 día');
  });

  it('formats dates with language-appropriate ordering', () => {
    const date = new Date('2026-11-22T10:30:00');
    expect(formatForumDate(date, 'en')).toMatch(/^11\/22\/26/);
    expect(formatForumDate(date, 'es')).toMatch(/^22\/11\/26/);
  });
});
