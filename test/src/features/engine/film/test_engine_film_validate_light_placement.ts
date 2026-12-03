import { AutoMovieEngineViolationCollector } from "@automovie/engine";
import type { IAutoMovieStageLight } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieEngineStaging } from "../../../../../packages/engine/src/film/AutoMovieEngineStaging";

/**
 * A staged light accepts geometry only for fields its kind can act on.
 *
 * Scenarios:
 *
 * 1. A directional light of intensity zero with a unit direction is valid.
 * 2. Negative intensity and a zero direction report at their source fields.
 * 3. A placed spot refuses a negative range and a zero cone angle.
 * 4. A shadow map belongs only to an active casting light and requires positive
 *    size and a strictly ordered clip interval.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios identify the separate geometry, intensity and shadow fields and the valid zero-intensity directional input.
 * @evidence contracts/development/testing.md#behavioral-verification The test validates actual staged-light records with a source-addressed collector, then compares the complete ordered list of findings from the distinct spot, direction and shadow cases.
 * @evidence contracts/development/testing.md#independent-expectations The valid direction is a unit vector and intensity zero is nonnegative. Negative intensity and a zero vector each fail their field. Spot range and angle and shadow map size and clip ordering follow their own distinct submitted violations.
 */
export function test_engine_film_validate_light_placement(): void {
  const out: AutoMovieEngineViolationCollector = new AutoMovieEngineViolationCollector();
  const key: IAutoMovieStageLight = {
    node: "fill",
    role: "fill",
    type: "directional",
    intensity: 0,
    direction: { x: 0, y: -1, z: 0 },
  };
  AutoMovieEngineStaging.validateLightPlacementShape(
    key,
    "$input.lights[0]",
    out,
  );
  AutoMovieEngineStaging.validateLightPlacementShape(
    { ...key, intensity: -1, direction: { x: 0, y: 0, z: 0 } },
    "$input.lights[1]",
    out,
  );
  AutoMovieEngineStaging.validateLightPlacementShape(
    {
      ...key,
      type: "spot",
      position: { x: 0, y: 3, z: 0 },
      range: -1,
      coneAngle: 0,
    },
    "$input.lights[2]",
    out,
  );
  AutoMovieEngineStaging.validateLightPlacementShape(
    { ...key, castShadow: true },
    "$input.lights[3]",
    out,
  );
  AutoMovieEngineStaging.validateLightPlacementShape(
    {
      ...key,
      castShadow: false,
      shadow: { mapSize: 0, bias: 0, normalBias: 0, near: 0, far: 0 },
    },
    "$input.lights[4]",
    out,
  );
  TestValidator.equals(
    "source fields identify invalid intensity, geometry and shadow settings",
    out.items.map(({ kind, path }) => [kind, path]),
    [
      ["range", "$input.lights[1].intensity"],
      ["range", "$input.lights[1].direction"],
      ["range", "$input.lights[2].range"],
      ["range", "$input.lights[2].coneAngle"],
      ["type", "$input.lights[3].shadow"],
      ["type", "$input.lights[4].shadow"],
      ["range", "$input.lights[4].shadow.mapSize"],
      ["range", "$input.lights[4].shadow.near"],
      ["range", "$input.lights[4].shadow.far"],
    ],
  );
}
