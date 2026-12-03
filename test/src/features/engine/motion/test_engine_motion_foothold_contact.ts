import {
  AutoMovieEngineMotionFoothold,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * A foothold aligns its sole, admits each vertex and reports available grip.
 *
 * Scenarios:
 *
 * 1. A flat contact and a 10 degree ramp admit the same requested plan point.
 * 2. Low traction slips, an explicit override holds, and a curb under one
 *    vertex refuses by gap. An occupied point or steep slope refuses.
 * 3. Missing geometry, invalid input and an unsupported relocation refuse.
 */
export function test_engine_motion_foothold_contact(): void {
  const radians: number = Math.PI / 18;
  const gradient: number = Math.tan(radians);
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const normal: IAutoMovieVector3 = {
    x: -Math.sin(radians),
    y: Math.cos(radians),
    z: 0,
  };
  const ramp: AutoMovieEngineMotionFoothold.IProps = {
    near: { x: 1, y: -99, z: 2 },
    heading: 90,
    sole: [
      { x: -0.05, y: 0, z: -0.125 },
      { x: 0.05, y: 0, z: -0.125 },
      { x: 0, y: 0, z: 0.125 },
    ],
    ground: {
      height: (x: number): number => x * gradient,
      normal: (): IAutoMovieVector3 => ({ x: -gradient, y: 1, z: 0 }),
      friction: (): number => 0.1,
    },
    radius: 0,
  };
  const found: ReturnType<typeof AutoMovieEngineMotionFoothold.find> =
    AutoMovieEngineMotionFoothold.find(ramp);
  if (!found.success) throw new Error(found.fix);
  const rampFoot: AutoMovieEngineMotionFoothold.IFoothold = found.value;
  TestValidator.predicate(
    "every ramp vertex touches and the heading goes directly uphill",
    vclose(rampFoot.position, { x: 1, y: gradient, z: 2 }) &&
      vclose(
        AutoMovieEngineQuaternion.rotateVector(rampFoot.rotation, up),
        normal,
      ) &&
      vclose(
        AutoMovieEngineQuaternion.rotateVector(rampFoot.rotation, {
          x: 0,
          y: 0,
          z: 1,
        }),
        { x: Math.cos(radians), y: Math.sin(radians), z: 0 },
      ) &&
      rampFoot.gaps.length === 3 &&
      rampFoot.gaps.every((gap: number): boolean => nclose(gap, 0)) &&
      nclose(rampFoot.slope, 10) &&
      nclose(rampFoot.demand, gradient) &&
      rampFoot.moved === 0 &&
      rampFoot.slips,
  );
  const flat: ReturnType<typeof AutoMovieEngineMotionFoothold.find> =
    AutoMovieEngineMotionFoothold.find({
      ...ramp,
      ground: { height: (): number => 4, normal: (): IAutoMovieVector3 => up },
      taken: [{ x: 1, y: -100, z: 2.25 }],
    });
  TestValidator.predicate(
    "flat support with unknown friction holds at exactly one sole length",
    flat.success &&
      vclose(flat.value.position, { x: 1, y: 4, z: 2 }) &&
      nclose(flat.value.demand, 0) &&
      !flat.value.slips,
  );
  const grip: ReturnType<typeof AutoMovieEngineMotionFoothold.find> =
    AutoMovieEngineMotionFoothold.find({ ...ramp, friction: gradient + 0.01 });
  TestValidator.predicate(
    "the supplied coefficient overrides terrain ice",
    grip.success && !grip.value.slips,
  );

  interface ICase {
    patch: Partial<AutoMovieEngineMotionFoothold.IProps>;
    type: AutoMovieEngineMotionFoothold.RefusalKind;
    axis: string;
  }
  const cases: readonly ICase[] = [
    { patch: { sole: [] }, type: "sole", axis: "sole" },
    { patch: { radius: -0.1 }, type: "radius", axis: "radius" },
    {
      patch: {
        ground: {
          ...ramp.ground,
          sample: () => ({ height: gradient, normal: null }),
        },
      },
      type: "normal",
      axis: "near",
    },
    {
      patch: {
        ground: {
          ...ramp.ground,
          normal: () => ({ x: NaN, y: 1, z: 0 }),
        },
      },
      type: "normal",
      axis: "near",
    },
    {
      patch: {
        ground: {
          ...ramp.ground,
          height: (x: number): number => (x > 1.1 ? NaN : x * gradient),
        },
      },
      type: "gap",
      axis: "near",
    },
    { patch: { slope: 9 }, type: "slope", axis: "near" },
    { patch: { slope: 9, radius: 0.1 }, type: "search", axis: "radius" },
    {
      patch: { taken: [{ x: 1, y: 500, z: 2.2 }] },
      type: "taken",
      axis: "near",
    },
    {
      patch: {
        ground: {
          ...ramp.ground,
          height: (x: number): number => x * gradient - (x > 1.1 ? 0.01 : 0),
        },
      },
      type: "gap",
      axis: "near",
    },
    {
      patch: {
        ground: {
          ...ramp.ground,
          height: (x: number): number => x * gradient + (x > 1.1 ? 0.01 : 0),
        },
      },
      type: "gap",
      axis: "near",
    },
  ];
  for (const planned of cases) {
    const result: ReturnType<typeof AutoMovieEngineMotionFoothold.find> =
      AutoMovieEngineMotionFoothold.find({ ...ramp, ...planned.patch });
    TestValidator.predicate(
      planned.type,
      !result.success &&
        result.type === planned.type &&
        result.axis === planned.axis,
    );
  }
}
