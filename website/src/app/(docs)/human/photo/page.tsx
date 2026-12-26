import type { Metadata } from "next";
import { SkipNavContent } from "nextra/components";
import type { ReactElement } from "react";

import { PHOTO_PEOPLE } from "../../../../components/photo/PHOTO_PEOPLE";
import { PhotoWorkspace } from "../../../../components/photo/PhotoWorkspace";

export const metadata: Metadata = {
  title: "Body, face and hair from photos",
  description: "Mark front and side photos locally and save editable Human parameters.",
};

export default function PhotoPage(): ReactElement {
  return <main className="am-app am-photo">
    <SkipNavContent />
    <header>
      <p className="am-overline">Human · Measurements</p>
      <h1>Measure from photos</h1>
      <p>Choose front and side photos of the same person standing upright. Use a level camera from a distance.
        Keep the arms clear of the torso. The photos stay in this browser.</p>
    </header>
    <PhotoWorkspace heads={Object.entries(PHOTO_PEOPLE).map(([id, { head, body, appearance }]) => ({
      id, head, sex: body.anatomy.sex, appearance,
    }))} />
  </main>;
}
