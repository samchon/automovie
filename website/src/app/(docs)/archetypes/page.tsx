import type { Metadata } from "next";
import { SkipNavContent } from "nextra/components";
import { type ReactElement, Suspense } from "react";

import { ObjectsHead } from "../../../components/objects/ObjectsHead";
import { GalleryCatalogue } from "../../../gallery/package/GalleryCatalogue";
import ObjectsMovie from "../../../movies/ObjectsMovie";

export const metadata: Metadata = {
  title: "Archetypes",
  description:
    "Explore parametric models from @automovie/archetypes. Inspect their dimensions, joints and contact sites.",
};

/**
 * The archetypes' route. The page reads its address, so it renders in the
 * browser, inside a boundary; the exported page carries the heading and a
 * loading note until it does.
 *
 * @returns The page.
 */
export default function ObjectsPage(): ReactElement {
  return (
    <>
      <SkipNavContent />
      <Suspense
        fallback={
          <main className="am-app">
            <ObjectsHead />
            <p className="am-status" role="status">
              Loading the archetypes.
            </p>
          </main>
        }
      >
        <ObjectsMovie catalogue={GalleryCatalogue.catalogue()} />
      </Suspense>
    </>
  );
}
