import type { MetadataRoute } from "next";

const site = (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/$/, "");

// Public pages are indexed; the app, links and auth flows are not.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/app", "/api", "/auth", "/share", "/invite", "/welcome"] },
    sitemap: `${site}/sitemap.xml`,
  };
}
