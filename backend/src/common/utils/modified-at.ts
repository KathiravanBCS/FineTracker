/** How far ahead of the server clock a device's clock may be before its time is capped. */
const maxClockSkewMs = 5 * 60 * 1000;

/**
 * The time a device says a record was changed, used to decide which of two changes wins. A device
 * whose clock runs ahead would otherwise win every conflict for as long as it is ahead, so times in
 * the future are capped at "now".
 */
export function clampModifiedAt(value: string | Date, now = new Date()): Date {
  const date = value instanceof Date ? value : new Date(value);

  if (Number.isNaN(date.getTime())) {
    return now;
  }

  return date.getTime() > now.getTime() + maxClockSkewMs ? now : date;
}
