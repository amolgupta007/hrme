/** True only when CRON_SECRET is set and the caller sent it. An unset secret rejects everyone. */
export function isCronRequest(req: Request): boolean {
  const secret = process.env.CRON_SECRET;
  return !!secret && req.headers.get("authorization") === `Bearer ${secret}`;
}
