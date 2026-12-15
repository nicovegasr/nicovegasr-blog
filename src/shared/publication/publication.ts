/** Published once its date has come, unless it is still a draft: the rule for posts, pills and series. */
export const isPublished = (entry: { publicationDate: Date; draft?: boolean }, now: Date = new Date()): boolean =>
  !entry.draft && entry.publicationDate.getTime() <= now.getTime();
