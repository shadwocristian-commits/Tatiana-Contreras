import type { MetadataRoute } from "next";
const base = "https://centroconexionesvincorai.vercel.app";
export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/api", "/cuenta", "/auth", "/mi-espacio"] }], sitemap: `${base}/sitemap.xml` };
}
