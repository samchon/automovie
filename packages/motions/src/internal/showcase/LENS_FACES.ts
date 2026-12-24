import type { IAutoMovieExpressionRecipe } from "@automovie/interface";

import { GESTURE_FACES } from "../gesture/GESTURE_FACES";

/** Faces for a lens. The weights are authored choices. */
export const LENS_FACES = {
  /** Calm and sure: the lids a little lower, a trace of a smile. */
  confident: {
    name: "lensConfident", bases: [],
    channels: { eyeSquintLeft: 0.25, eyeSquintRight: 0.25, mouthSmileLeft: 0.15, mouthSmileRight: 0.15 },
  },
  smile: GESTURE_FACES.smile,
  grin: GESTURE_FACES.grin,

  /** A bright smile with one eye shut. */
  winkLeft: {
    name: "lensWinkLeft", bases: [],
    channels: {
      eyeBlinkLeft: 1, cheekSquintLeft: 0.6, cheekSquintRight: 0.35, mouthSmileLeft: 0.75, mouthSmileRight: 0.65,
    },
  },
  winkRight: {
    name: "lensWinkRight", bases: [],
    channels: {
      eyeBlinkRight: 1, cheekSquintLeft: 0.35, cheekSquintRight: 0.6, mouthSmileLeft: 0.65, mouthSmileRight: 0.75,
    },
  },
} as const satisfies Readonly<Record<string, IAutoMovieExpressionRecipe>>;
