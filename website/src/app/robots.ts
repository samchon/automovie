import type { MetadataRoute } from "next";

import { SITE_BASE } from "../SITE_BASE";
import { SITE_ORIGIN } from "../SITE_ORIGIN";

/** The export writes `robots.txt` once, at build time. */
export const dynamic = "force-static";

/**
 * Lets every crawler read the site and points it at the sitemap.
 *
 * @returns The rules.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${SITE_ORIGIN}${SITE_BASE}/sitemap.xml`,
  };
}
