import type { IHandPlace } from "../gesture/IHandPlace";
import type { handDigits } from "../hand/handDigits";

const UP = { x: 0, y: 1, z: 0 } as const;
const AHEAD = { x: 0, y: 0, z: 1 } as const;

/** Where a free hand is shown to a lens and what its fingers do. The numbers are authored choices. */
export const LENS_HANDS = {
  /** Fingertips at the edge of a collar. */
  collar: {
    at: {
      from: { region: "throat" }, out: 0.35, up: -0.2, ahead: 0.12,
      fingers: { x: -0.7, y: 0.7, z: 0 }, palm: { x: 0, y: 0, z: -1 },
    },
    fingers: "eased",
  },

  /** Beside the cheek, clear of it, the palm to the lens. */
  victory: { at: { from: { side: "cheek" }, out: 0.45, up: 0.1, ahead: 0.3, fingers: UP, palm: AHEAD }, fingers: "victory" },
  claw: { at: { from: { side: "cheek" }, out: 0.45, up: 0.05, ahead: 0.35, fingers: UP, palm: AHEAD }, fingers: "claw" },
  fingerHeart: {
    at: { from: { side: "cheek" }, out: 0.4, up: -0.15, ahead: 0.4, fingers: UP, palm: { x: -1, y: 0, z: 0 } },
    fingers: "fingerHeart",
  },

  /** Out beside the head, open. */
  wave: { at: { from: { side: "shoulder" }, out: 0.7, up: 1.1, ahead: 0.5, fingers: UP, palm: AHEAD }, fingers: "eased" },
} as const satisfies Readonly<Record<string, { readonly at: IHandPlace; readonly fingers: handDigits.Fingers }>>;
