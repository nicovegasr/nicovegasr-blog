import { describe, expect, it } from 'vitest';
import { isPublished } from './publication';

describe('isPublished', () => {
  const now = new Date('2026-01-10T10:00:00Z');

  it('publishes from the publication date on', () => {
    expect(isPublished({ publicationDate: new Date('2026-01-01') }, now)).toBe(true);
    expect(isPublished({ publicationDate: now }, now)).toBe(true);
    expect(isPublished({ publicationDate: new Date('2026-01-20') }, now)).toBe(false);
  });

  it('keeps drafts out whatever their date', () => {
    expect(isPublished({ publicationDate: new Date('2026-01-01'), draft: true }, now)).toBe(false);
  });
});
