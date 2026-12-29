import type { MetadataRoute } from "next";
import { site } from "@/config/site";

// /confirm and /unsubscribe carry a noindex header, which only works if crawlers may read them.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/" }, sitemap: `${site.domain}/sitemap.xml` };
}
