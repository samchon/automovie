import type { MetadataRoute } from "next";
import { generateStaticParamsFor } from "nextra/pages";

import { SITE_BASE } from "../SITE_BASE";
import { SITE_ORIGIN } from "../SITE_ORIGIN";

/** The export writes `sitemap.xml` once, at build time. */
export const dynamic = "force-static";

/**
 * Index the landing page, guides and tools. Forwarding pages carry `noindex`.
 *
 * @returns The sitemap.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const guide: { mdxPath?: string[] }[] = await generateStaticParamsFor(
    "mdxPath",
  )();
  const paths: string[] = [
    "",
    ...guide.map((p: { mdxPath?: string[] }): string =>
      (p.mdxPath ?? []).join("/"),
    ),
    "archetypes",
    "motions",
    "human",
    "human/photo",
  ];
  return [...new Set(paths)].map(
    (path: string): MetadataRoute.Sitemap[number] => ({
      url: `${SITE_ORIGIN}${SITE_BASE}/${path === "" ? "" : `${path}/`}`,
    }),
  );
}
