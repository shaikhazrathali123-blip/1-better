import dns from "node:dns";

/**
 * `mongodb+srv://` URIs need SRV + TXT DNS lookups. Node does those with
 * its own resolver (c-ares) against the OS's DNS servers, and some routers
 * and phone hotspots answer them badly (EBADRESP / ESERVFAIL / ECONNREFUSED)
 * even though the OS resolver works. When that happens we retry once using
 * public resolvers. This only affects dns.resolve* calls (SRV/TXT here);
 * normal hostname lookups (fetch, sockets) keep using the OS.
 *
 * Override the fallback list with MONGODB_DNS_SERVERS="8.8.8.8,1.1.1.1",
 * or set it to "off" to disable.
 */
const SRV_DNS_ERRORS = new Set(["EBADRESP", "ESERVFAIL", "ECONNREFUSED", "ETIMEOUT", "ENOTFOUND", "EREFUSED"]);

export function isSrvDnsError(err: unknown): boolean {
  const e = err as { code?: string; syscall?: string; cause?: unknown };
  if (e?.code && SRV_DNS_ERRORS.has(e.code) && /^query(Srv|Txt)$/.test(e.syscall ?? "")) return true;
  return e?.cause ? isSrvDnsError(e.cause) : false;
}

/** Point Node's resolver at public DNS. Returns false if disabled or already applied. */
export function usePublicDns(): boolean {
  const setting = process.env.MONGODB_DNS_SERVERS?.trim();
  if (setting === "off") return false;
  const servers = (setting || "8.8.8.8,1.1.1.1,8.8.4.4").split(",").map((s) => s.trim()).filter(Boolean);
  const current = dns.getServers();
  if (servers.every((s) => current.includes(s))) return false;
  dns.setServers(servers);
  console.warn(`[db] SRV DNS lookup failed on the system resolver; retrying via ${servers.join(", ")}.`);
  return true;
}

/** Run a connect function; on an SRV/TXT DNS failure, switch to public DNS and retry once. */
export async function withDnsFallback<T>(connect: () => Promise<T>): Promise<T> {
  try {
    return await connect();
  } catch (err) {
    if (isSrvDnsError(err) && usePublicDns()) return connect();
    throw err;
  }
}
