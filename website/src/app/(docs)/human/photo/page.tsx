import { PLAYGROUND_BODIES } from "@automovie/gallery/compute";
import type { Metadata } from "next";
import type { ReactElement } from "react";

import { PhotoWorkspace } from "../../../../components/photo/PhotoWorkspace";

export const metadata: Metadata = {
  title: "Body, face and hair from photos",
  description: "Mark front and side photos locally and save editable Human parameters.",
};

export default function PhotoPage(): ReactElement {
  return <main className="am-app am-photo">
    <header>
      <p className="am-overline">Human · Measurements</p>
      <h1>Measure from photos</h1>
      <p>Choose front and side photos of the same person standing upright. Use a level camera from a distance.
        Keep the arms clear of the torso. The photos stay in this browser.</p>
    </header>
    <PhotoWorkspace heads={Object.entries(PLAYGROUND_BODIES).map(([id, body]) => ({
      id, head: body.parameters.head, sex: body.parameters.body.anatomy.sex,
      appearance: body.parameters.appearance,
    }))} />
  </main>;
}
