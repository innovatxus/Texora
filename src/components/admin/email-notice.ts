/**
 * Adds whether the customer was emailed to a back office success message,
 * for actions whose result reports `emailed`.
 */
export function withEmailNotice(done: string, data: unknown): string {
  if (typeof data !== "object" || data === null || !("emailed" in data)) return done;
  return data.emailed === true
    ? `${done}. The customer has been emailed.`
    : `${done}. The customer email wasn't sent; check the email log.`;
}
