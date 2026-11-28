import { AutoMovieEngineFilmResponse } from "@automovie/engine";
import type {
  AutoMovieToneMapping,
  IAutoMovieFilmOptics,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";

/**
 * The film's CPU response applies three.js r187's own `ACESFilmicToneMapping`,
 * `AgXToneMapping` and `NeutralToneMapping`, the shader functions both GPU
 * paths compile, and Khronos PBR Neutral keeps the hue of a saturated highlight
 * that ACES turns.
 *
 * The expectations were evaluated in float64 from
 * `three/src/renderers/shaders/ShaderChunk/tonemapping_pars_fragment.glsl.js`
 * at three@0.187.0, with each GLSL column-major `mat3` parsed from the chunk
 * text rather than retyped, then clamped and sRGB encoded.
 *
 * Scenarios:
 *
 * 1. At an exposure where `1.2 × 2^ev100` is 1, 18% grey, a toe shadow `[0.02,
 *    0.01, 0.005]`, a saturated ember `[4, 0.4, 0.05]` and a saturated sky
 *    `[0.1, 0.2, 6]` respond as three.js's chunk gives under `acesFilmic`,
 *    `agx` and `neutral`.
 * 2. Decoded back to linear light, `neutral` keeps the opponent hue of the ember
 *    and the sky within 1e-9°, while `acesFilmic` turns each by more than 10°.
 */
export function test_engine_film_respond_film_color_tone_curves(): void {
  // 1. Pinned values of three.js's curves.
  for (const reference of REFERENCES) {
    const observed: [number, number, number] = respond(
      reference.curve,
      INPUTS[reference.input],
    );
    TestValidator.predicate(
      `${reference.curve} of ${reference.input} matches three.js`,
      observed.every((value: number, k: number): boolean =>
        nclose(value, reference.expected[k]!, VALUE_TOLERANCE),
      ),
    );
  }

  // 2. Neutral keeps the highlight hue; ACES turns it.
  for (const input of ["ember", "sky"] as const) {
    const source: number = hue(INPUTS[input]);
    const kept: number = hue(respond("neutral", INPUTS[input]).map(decode));
    const turned: number = hue(
      respond("acesFilmic", INPUTS[input]).map(decode),
    );
    TestValidator.predicate(
      `neutral keeps the hue of the ${input}`,
      nclose(kept, source, HUE_TOLERANCE),
    );
    TestValidator.predicate(
      `ACES turns the hue of the ${input}`,
      Math.abs(turned - source) > 10,
    );
  }
}

type Rgb = [number, number, number];

/** The named inputs. */
type InputName = "grey" | "shadow" | "ember" | "sky";

/** Linear Rec. 709 inputs, in nits at unit exposure scale. */
const INPUTS: Record<InputName, Rgb> = {
  grey: [0.18, 0.18, 0.18],
  shadow: [0.02, 0.01, 0.005],
  ember: [4, 0.4, 0.05],
  sky: [0.1, 0.2, 6],
};

/** One expected encoded response. */
interface IReference {
  curve: AutoMovieToneMapping;
  input: InputName;
  expected: Rgb;
}

/** Three.js's float64 responses, clamped and sRGB encoded. */
const REFERENCES: readonly IReference[] = [
  {
    curve: "acesFilmic",
    input: "grey",
    expected: [0.49898778363216206, 0.4989877836321622, 0.4989854753429978],
  },
  {
    curve: "agx",
    input: "grey",
    expected: [0.5005479114395046, 0.5004979845313973, 0.5004945413996932],
  },
  {
    curve: "neutral",
    input: "grey",
    expected: [0.41002090229764787, 0.41002090229764787, 0.41002090229764787],
  },
  {
    curve: "acesFilmic",
    input: "shadow",
    expected: [0.07400694112280226, 0.03199712156057818, 0.012288854099311276],
  },
  {
    curve: "agx",
    input: "shadow",
    expected: [0.13801228139021401, 0.06730252624935162, 0.022777463970228447],
  },
  {
    curve: "neutral",
    input: "shadow",
    expected: [0.1291474431258032, 0.06250552271306303, 0.002018750000000002],
  },
  {
    curve: "acesFilmic",
    input: "ember",
    expected: [0.9999999999999999, 0.8146414135948662, 0.5109591669572786],
  },
  {
    curve: "agx",
    input: "ember",
    expected: [0.9999999999999999, 0.7347162958385889, 0.605866661438401],
  },
  {
    curve: "neutral",
    input: "ember",
    expected: [0.9926154021245365, 0.6394525164307998, 0.5896438324446598],
  },
  {
    curve: "acesFilmic",
    input: "sky",
    expected: [0.7586758669571483, 0.6147456439289629, 0.9999999999999999],
  },
  {
    curve: "agx",
    input: "sky",
    expected: [0.6495971058922253, 0.7649804891419841, 0.9999999999999999],
  },
  {
    curve: "neutral",
    input: "sky",
    expected: [0.6860008736763656, 0.6928124630644026, 0.9953311334382869],
  },
];

/**
 * The exposure scale `1 / (1.2 × 2^ev100)` is 1 up to one rounding, which the
 * curves' slopes, at most about 3 here, keep far below this bound.
 */
const VALUE_TOLERANCE: number = 1e-12;

/** The sRGB round trip leaves a hue error of a few ulps of a degree. */
const HUE_TOLERANCE: number = 1e-9;

/** The encoded response of `color` under `curve` at unit exposure scale. */
function respond(curve: AutoMovieToneMapping, color: Rgb): Rgb {
  const optics: IAutoMovieFilmOptics = {
    ev100: -Math.log2(1.2),
    toneMapping: curve,
  };
  return AutoMovieEngineFilmResponse.respondAutoMovieFilmColor({
    color,
    optics,
  });
}

/** The inverse sRGB transfer of IEC 61966-2-1. */
function decode(value: number): number {
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

/**
 * The opponent hue angle in degrees, `atan2(√3 (g − b), 2r − g − b)`, which a
 * common positive scale and a common offset of all three channels leave
 * unchanged.
 */
function hue(color: readonly number[]): number {
  const [r, g, b]: readonly number[] = color;
  return (
    (Math.atan2(Math.sqrt(3) * (g! - b!), 2 * r! - g! - b!) * 180) / Math.PI
  );
}
