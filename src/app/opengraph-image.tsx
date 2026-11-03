import { ImageResponse } from "next/og";

// The preview image shown when a Darshak link is shared on WhatsApp, LinkedIn or X.
export const alt = "Darshak — know what changed in your business, and why";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  const bars = [38, 52, 46, 64, 58, 72, 68, 90];
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#ffffff", padding: 72, fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: 640 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div style={{ width: 56, height: 56, borderRadius: 14, background: "#0F172A", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 34, fontWeight: 700 }}>
              d
            </div>
            <div style={{ fontSize: 34, fontWeight: 700, color: "#0F172A" }}>darshak</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <div style={{ fontSize: 60, fontWeight: 700, color: "#0F172A", lineHeight: 1.1 }}>Know what changed in your business — and why</div>
            <div style={{ fontSize: 26, color: "#64748B" }}>Excel, Tally, Shopify and your database, explained in plain language.</div>
          </div>
          <div style={{ fontSize: 22, color: "#3538CD", fontWeight: 600 }}>Start free · no credit card</div>
        </div>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 14, marginLeft: 56, paddingBottom: 40 }}>
          {bars.map((h, i) => (
            <div key={i} style={{ width: 34, height: h * 4.4, borderRadius: 6, background: i === bars.length - 1 ? "#3538CD" : "#C9CBF2" }} />
          ))}
        </div>
      </div>
    ),
    size,
  );
}
