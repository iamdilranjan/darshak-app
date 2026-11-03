// Whether an inbound email really came from the address in its From header, using the
// checks the receiving provider recorded (Postmark passes them on as headers):
//   Received-SPF: Pass ... envelope-from=<someone@domain>
//   Authentication-Results: ...; dkim=pass header.d=domain; dmarc=pass header.from=domain
// The domain that passed must be the From address's own domain (or a parent of it).
type Header = { Name?: string; Value?: string };

const domainOf = (address: string) => address.split("@")[1]?.toLowerCase() ?? "";
const aligned = (passed: string, fromDomain: string) =>
  !!passed && !!fromDomain && (fromDomain === passed || fromDomain.endsWith(`.${passed}`));

export function senderVerified(from: string, headers: Header[] | undefined): boolean {
  const fromDomain = domainOf(from);
  if (!fromDomain) return false;
  const values = (name: string) =>
    (headers ?? []).filter((h) => h.Name?.toLowerCase() === name).map((h) => h.Value ?? "");

  for (const spf of values("received-spf")) {
    const envelope = /envelope-from=<?([^>;\s]+)>?/i.exec(spf)?.[1] ?? "";
    if (/^\s*pass\b/i.test(spf) && aligned(domainOf(envelope), fromDomain)) return true;
  }
  for (const results of values("authentication-results")) {
    const dmarc = /dmarc=pass[^;]*header\.from=([^\s;]+)/i.exec(results)?.[1]?.toLowerCase();
    if (dmarc && aligned(dmarc, fromDomain)) return true;
    for (const m of results.matchAll(/dkim=pass[^;]*header\.(?:d|i)=@?([^\s;]+)/gi)) {
      if (aligned(m[1].toLowerCase(), fromDomain)) return true;
    }
  }
  return false;
}
