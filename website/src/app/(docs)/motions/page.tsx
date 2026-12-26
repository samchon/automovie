import type { Metadata } from "next";
import { SkipNavContent } from "nextra/components";
import type { ReactElement } from "react";

import { Showcase } from "../../../showcase/player/Showcase";

export const metadata: Metadata = {
  title: "Motion studies",
  description:
    "Play a staged scene, step through its contacts and inspect the compiler’s findings.",
};

/** The catalogue exports as static HTML. Selecting a scene starts its inspector. */
export default function MotionsPage(): ReactElement {
  return (
    <>
      <SkipNavContent />
      <Showcase />
    </>
  );
}
