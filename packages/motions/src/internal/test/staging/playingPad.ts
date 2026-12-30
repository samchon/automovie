import type { IAutoMovieStagingBody } from "@automovie/interface";

import { LEVEL } from "../../statement/LEVEL";
import { ORIGIN } from "../../statement/ORIGIN";

/** Independent sliders exercise the clocks without an arm solver or an automatic fingering policy. */
export function playingPad(id: string, sites: readonly string[], moving: boolean): IAutoMovieStagingBody {
  return {
    id, fixed: true, start: { in: { type: "world" }, place: { position: ORIGIN, rotation: LEVEL } },
    rig: {
      type: "rig", id,
      links: ["post", "bar"].map((link) => ({ id: link, mass: null, solids: [] })),
      joints: [{
        id: "across", parent: "post", child: "bar", frame: { position: ORIGIN, rotation: LEVEL },
        motion: { type: "axes", axes: moving ? [
          { id: "x", motion: "slide", direction: { x: 1, y: 0, z: 0 }, range: { least: -1, most: 1 }, rest: 0 },
        ] : [] },
      }],
      sites: sites.map((name, i) => ({
        id: name, surface: { type: "point" },
        on: { type: "link", id: "bar", frame: { position: { x: i * 0.02, y: 0, z: 0 }, rotation: LEVEL } },
      })),
    },
  };
}
