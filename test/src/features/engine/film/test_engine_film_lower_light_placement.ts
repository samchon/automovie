import type {
  IAutoMovieLight,
  IAutoMovieStageLight,
  IAutoMovieStageLightLegacyDirectional,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieEngineStaging } from "../../../../../packages/engine/src/film/AutoMovieEngineStaging";
import { qclose } from "../../internal/qclose";

/**
 * The shortest quarter turn uses one trigonometric pair and unit-scale
 * products.
 */
const AIM_ROUNDING: number = 16 * Number.EPSILON;

/**
 * Light placement chooses a world transform, optical defaults and supplied
 * shadow settings for the exact authored light kind.
 *
 * Scenarios:
 *
 * 1. A spot aimed along +X rotates local −Z by −90° about +Y. Its default range
 *    and cone are 0 and 45°, without replacing the supplied shadow map.
 * 2. A point stays unrotated, with its authored world-position and range.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios identify the spot aim convention and defaults, supplied shadow identity and the unrotated positioned point light.
 * @evidence contracts/development/testing.md#behavioral-verification The test calls the staging light lowerer with a positioned spot and point. It checks rotation, optical fields, shadow record and the world transform and neutral color.
 * @evidence contracts/development/testing.md#independent-expectations Rotating local negative Z by a negative 90-degree Y turn gives positive X, so the expected quaternion uses signed sqrt(1/2). The spot omits range and cone and uses literal defaults. The point's authored translation and four-metre range remain exact.
 */
export function test_engine_film_lower_light_placement(): void {
  const spot: IAutoMovieStageLight = {
    node: "spot",
    type: "spot",
    position: { x: 1, y: 2, z: 3 },
    direction: { x: 1, y: 0, z: 0 },
    intensity: 1,
    castShadow: true,
    shadow: { mapSize: 256, bias: 0, normalBias: 0, near: 0.25, far: 8 },
  };
  const lowered: IAutoMovieLight = AutoMovieEngineStaging.lowerLightPlacement(
    spot,
  );
  TestValidator.predicate(
    "the spot aims −Z at +X and takes the default optical bounds",
    lowered.type === "spot" &&
      lowered.range === 0 &&
      lowered.coneAngle === 45 &&
      lowered.castShadow === true &&
      lowered.shadow === spot.shadow &&
      qclose(
        lowered.transform.rotation,
        { x: 0, y: -Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
        AIM_ROUNDING,
      ),
  );
  const point: IAutoMovieLight = AutoMovieEngineStaging.lowerLightPlacement({
    node: "point",
    type: "point",
    position: { x: 0, y: 1, z: 2 },
    range: 4,
    intensity: 1,
  });
  const legacy: IAutoMovieStageLightLegacyDirectional = {
    node: "sun",
    intensity: 100,
    direction: { x: 0, y: 0, z: -1 },
  };
  TestValidator.equals(
    "legacy and tagged directional placements lower identically",
    AutoMovieEngineStaging.lowerLightPlacement(legacy),
    AutoMovieEngineStaging.lowerLightPlacement({
      ...legacy,
      type: "directional",
    }),
  );
  TestValidator.predicate(
    "the point has no aim and keeps its range",
    point.type === "point" && point.range === 4,
  );
  TestValidator.equals(
    "the point's world frame and neutral color",
    [point.transform, point.color],
    [
      {
        translation: { x: 0, y: 1, z: 2 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      },
      { r: 1, g: 1, b: 1, a: null, hex: null },
    ],
  );
}
