import type { Metadata } from "next";
import { SkipNavContent } from "nextra/components";
import type { ReactElement } from "react";

import { MotionGallery } from "../../../showcase/player/MotionGallery";

export const metadata: Metadata = {
  title: "Motions",
  description: "Watch people walk, jump, dance and cheer in 3D, and look at each motion from any side.",
};

/** The gallery of motion examples. The cards export as static HTML and fetch their pictures later. */
export default function MotionsPage(): ReactElement {
  return (
    <>
      <SkipNavContent />
      <MotionGallery />
    </>
  );
}
