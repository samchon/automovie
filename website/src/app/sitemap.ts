import type { MetadataRoute } from "next";
import { generateStaticParamsFor } from "nextra/pages";

import { SCENES } from "@automovie/gallery";
import type { IScene } from "@automovie/gallery";
import { SITE_BASE } from "../SITE_BASE";
import { SITE_ORIGIN } from "../SITE_ORIGIN";
import { MotionIndex } from "../motions/package/MotionIndex";

/** The export writes `sitemap.xml` once, at build time. */
export const dynamic = "force-static";

/**
 * Every page a search engine should index: the landing page, the guide, the
 * catalogues, each scene study and each motion. Forwarding pages are left
 * out, because they carry `noindex`.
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
    "gallery",
    "archetypes",
    "scenes",
    ...SCENES.filter((s: IScene): boolean => s.hidden !== true).map(
      (s: IScene): string => `scenes/${s.id}`,
    ),
    "motions",
    ...MotionIndex.names().map((name: string): string => `motions/${name}`),
  ];
  return [...new Set(paths)].map(
    (path: string): MetadataRoute.Sitemap[number] => ({
      url: `${SITE_ORIGIN}${SITE_BASE}/${path === "" ? "" : `${path}/`}`,
    }),
  );
}
