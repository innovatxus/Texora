const DAY = 60 * 60 * 24;

/** A registry lifetime in plain words: "5 days", "6 months", "12 months", "2 years". */
export function describeLifetime(seconds: number | null): string {
  if (seconds === null) return "Until you close the tab or browser";
  const days = Math.round(seconds / DAY);
  if (days < 1) return "Less than a day";
  if (days > 365 && days % 365 === 0) return `${days / 365} years`;
  if (days % 30 === 0 || days === 365) {
    const months = days === 365 ? 12 : days / 30;
    return months === 1 ? "1 month" : `${months} months`;
  }
  return days === 1 ? "1 day" : `${days} days`;
}
