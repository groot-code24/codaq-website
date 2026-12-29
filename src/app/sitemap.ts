import type { MetadataRoute } from "next";
import { site } from "@/config/site";

export default function sitemap(): MetadataRoute.Sitemap {
  // "/credits" is left out while its footer link is commented out.
  return ["", "/privacy"].map((path) => ({ url: `${site.domain}${path}` }));
}
