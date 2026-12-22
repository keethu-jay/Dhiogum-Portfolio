const windowMs = 10 * 60 * 1000;
const maxHits = 5;
const hits = new Map<string, number[]>();

/** True when this address has already sent too many inquiries in a short time. */
export function inquiryLimited(address: string) {
  const now = Date.now();
  const recent = (hits.get(address) ?? []).filter((time) => now - time < windowMs);
  if (recent.length >= maxHits) {
    hits.set(address, recent);
    return true;
  }

  recent.push(now);
  hits.set(address, recent);
  return false;
}
