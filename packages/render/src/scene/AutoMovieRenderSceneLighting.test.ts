import type {
  IAutoMovieAreaLight,
  IAutoMovieLightBase,
  IAutoMoviePointLight,
  IAutoMovieSpotLight,
} from "@automovie/interface";
import { PointLight, RectAreaLight, SpotLight } from "three";

import { nclose } from "../../../../test/src/support/numeric/nclose";
import { vclose } from "../../../../test/src/support/numeric/vclose";
import { assert, test } from "../../../../test/src/support/unit";
import { AutoMovieRenderSceneLighting } from "../index";

test("maps staged color and type-specific dimensions to native lights", (): void => {
  /** Multiplication and division by 180 contribute at most two ulps near pi/6. */
  const ANGLE_TOLERANCE: number = 2 * Number.EPSILON;

  /** Linear colour and length samples are copied as exact binary fractions. */
  const COPY_TOLERANCE: number = 0;

  const common: IAutoMovieLightBase = {
    id: "key",
    color: { r: 0.25, g: 0.5, b: 0.75, a: null, hex: null },
    transform: {
      translation: { x: 1, y: 2, z: -4 },
      rotation: { x: 0.5, y: -0.5, z: 0.5, w: 0.5 },
      scale: { x: 1, y: 1, z: 1 },
    },
    intensity: 8,
  };
  const authored: IAutoMovieSpotLight = {
    ...common,
    type: "spot",
    range: 12,
    coneAngle: 30,
  };
  const spot: SpotLight = new SpotLight();
  AutoMovieRenderSceneLighting.applyLightState(spot, authored);
  assert.equal(
    (() =>
      vclose(spot.position, authored.transform.translation, COPY_TOLERANCE) &&
      nclose(spot.quaternion.y, -0.5, COPY_TOLERANCE) &&
      nclose(spot.color.r, 0.25, COPY_TOLERANCE) &&
      nclose(spot.color.g, 0.5, COPY_TOLERANCE) &&
      nclose(spot.color.b, 0.75, COPY_TOLERANCE) &&
      nclose(spot.intensity, 8, COPY_TOLERANCE) &&
      nclose(spot.distance, 12, COPY_TOLERANCE) &&
      nclose(spot.angle, Math.PI / 6, ANGLE_TOLERANCE))(),
    true,
    "spot placement and emission",
  );

  const point: PointLight = new PointLight();
  point.distance = 10;
  const punctual: IAutoMoviePointLight = { ...common, type: "point", range: 0 };
  AutoMovieRenderSceneLighting.applyLightState(point, punctual);
  assert.equal(
    nclose(point.distance, 0, COPY_TOLERANCE),
    true,
    "point range has no falloff cutoff",
  );

  const panel: RectAreaLight = new RectAreaLight();
  const area: IAutoMovieAreaLight = {
    ...common,
    type: "area",
    width: 2,
    height: 0.5,
  };
  AutoMovieRenderSceneLighting.applyLightState(panel, area);
  assert.equal(
    (() =>
      nclose(panel.width, 2, COPY_TOLERANCE) &&
      nclose(panel.height, 0.5, COPY_TOLERANCE))(),
    true,
    "unequal panel dimensions",
  );
});
