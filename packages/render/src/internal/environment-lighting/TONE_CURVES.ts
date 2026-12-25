import type { AutoMovieToneMapping } from "@automovie/interface";
import * as THREE from "three";

/** One tone curve as three.js draws it. */
interface IToneCurve {
  /** The renderer's own setting. */
  readonly renderer: THREE.ToneMapping;

  /** Its function in the chunk `tonemapping_pars_fragment`, null for none. */
  readonly shader: string | null;
}

/**
 * The tone curves, one record each. The film's final pass numbers them in this
 * order.
 */
export const TONE_CURVES: { readonly [Curve in AutoMovieToneMapping]: IToneCurve } = {
  none: { renderer: THREE.NoToneMapping, shader: null },
  acesFilmic: {
    renderer: THREE.ACESFilmicToneMapping,
    shader: "ACESFilmicToneMapping",
  },
  agx: { renderer: THREE.AgXToneMapping, shader: "AgXToneMapping" },
  neutral: { renderer: THREE.NeutralToneMapping, shader: "NeutralToneMapping" },
};
