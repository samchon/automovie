import { AutoMovieMotionSocial } from "@automovie/motions";

import { FREE, type ISceneRecipe, START, frame, mark, stand } from "../../catalog/stage";
import { point, reach, reverse, withdraw } from "./handling";
import { pair, sideView } from "./social";

export function recipe(_seed: number): ISceneRecipe {
  const host = frame("host", "rightPalm");
  const guest = frame("guest", "rightPalm");
  const open = { type: "open" } as const;
  const hold = { turnX: open, turnY: open, turnZ: open };
  return {
    actors: pair(0.83),
    statements: [
      stand("host"), stand("guest"),
      AutoMovieMotionSocial.pinkyPromise({
        id: "promise", from: START, offers: reach(host, point(-0.05, 1.2, 0), 0.68),
        arrives: 0.68, receives: FREE, bearings: [], balanced: [],
        hook: {
          clasp: { a: frame("host", "rightLittlePad"), b: reverse(frame("guest", "rightLittlePad")), hold },
          loads: 0.21, closes: [],
          shake: {
            frames: [host, guest], along: { x: 0, y: 1, z: 0 },
            amplitude: 0.027, period: 0.42, lasts: 0.84, ramp: 0.1,
          },
        },
        stamp: { a: frame("host", "rightThumbPad"), b: frame("guest", "rightThumbPad"), hold },
        stamps: 0.3, presses: 0.27,
        returns: [withdraw("host", "right"), withdraw("guest", "right")],
      }),
    ],
    camera: sideView, end: mark("promise/end", 0.28),
    events: [
      { id: "promise/contact", label: "Link little fingers" },
      { id: "promise/stamped", label: "Press thumbs" },
      { id: "promise/leaves", label: "Unlock" },
    ],
    checks: ["Inspect the little fingertips during both shakes and the thumb pads at the seal."],
  };
}
