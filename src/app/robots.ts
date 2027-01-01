import type { MetadataRoute } from "next";
import { site } from "@/config/site";

// /unsubscribe carries a noindex header, which only works if crawlers may read it.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/" }, sitemap: `${site.domain}/sitemap.xml` };
}
