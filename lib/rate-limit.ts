import { RATE_LIMIT_INTERVAL } from '@/lib/constants/constants';

const INTERVAL_MS = RATE_LIMIT_INTERVAL * 1000;

// Best effort only: this Map is per server instance and is lost on restart.
// The Vercel Firewall rule for /api/email is the limit that holds everywhere.
const lastSentAt = new Map<string, number>();

/**
 * Claims the single send allowed per IP per interval.
 * Returns 0 when claimed, otherwise the milliseconds left to wait.
 */
export function claimSend(ip: string): number {
  const now = Date.now();

  lastSentAt.forEach((sentAt, key) => {
    if (now - sentAt >= INTERVAL_MS) lastSentAt.delete(key);
  });

  const sentAt = lastSentAt.get(ip);
  if (sentAt !== undefined) return sentAt + INTERVAL_MS - now;

  lastSentAt.set(ip, now);
  return 0;
}

/** Gives the claim back when the message could not be sent. */
export function releaseSend(ip: string) {
  lastSentAt.delete(ip);
}
