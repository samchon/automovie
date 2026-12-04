import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanFrame as Frame,
} from "@automovie/motions";
import { assert } from "../../../../../test/src/support/unit";

import { captureRefusal } from "../../../../../test/src/features/internal/captureRefusal";
import { humanFixtureBody } from "../../../../../test/src/features/internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/features/internal/motionActionContext";
import { nclose } from "../../../../../test/src/features/internal/nclose";
import { vclose } from "../../../../../test/src/features/internal/vclose";

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const FORWARD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
const TURN = AutoMovieEngineQuaternion.prepareAxisAngle(UP);
const TOLERANCE: number = AutoMovieEngineFilmTolerance.REFINEMENT;

/**
 * Read nested target position, aim and turn in one action clock.
 *
 * Scenarios:
 * 1. Moving A and B interpolate at three seconds in each axes choice.
 * 2. A nested turn follows the same target, and a moving aim reports its rate.
 * 3. An out-of-range share, coincident aim and parallel roll name their axes.
 */
export async function test_motions_authoring_frame_targets(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const base = motionActionContext(body, {}, { offset: 4, yaw: -90 });
  const position = (film: number): IAutoMovieVector3 => ({
    x: film - 4,
    y: 0,
    z: 0,
  });
  const context: IAutoMovieMotionHumanActionContext = {
    ...base,
    prop: (subject) => ({
      prop: {
        subject,
        frame: { position: position(4), rotation: TURN(90) },
        points: {},
      },
      frame: (film) => ({ position: position(film), rotation: TURN(90) }),
    }),
  };
  const a: IAutoMovieMotionFrameTarget = { type: "root", entity: "moving" };
  const b: IAutoMovieMotionFrameTarget = world({ x: 2, y: 1, z: 0 }, TURN(180));
  const between = { type: "between", a, b, share: 0.25 } as const;
  const up = world(UP);
  const origin = world({ x: 0, y: 0, z: 0 });
  const aimed = { type: "aimed", at: a, toward: b, roll: origin } as const;
  const sample = Frame.prepareSample(context, { target: aimed });
  const distance = Frame.prepareDistance(context, { from: a, to: b });
  const level = Frame.prepareLevel(context, { target: aimed });
  const worldLevel = Frame.prepareLevel(context, { target: origin });
  const spin = Frame.prepareAt(context, {
    target: { type: "turn", of: between, from: origin, to: up, degrees: 90 },
  });
  for (const [axes, expected] of [
    ["a", { x: 1, y: 0, z: 0 }],
    ["b", { x: 0, y: 0, z: -1 }],
    ["world", FORWARD],
    ["root", { x: -1, y: 0, z: 0 }],
  ] as const) {
    const read = Frame.prepareAt(context, { target: { ...between, axes } });
    for (const t of [0, 0.5, 1]) {
      const x: number = 0.75 * t + 0.5;
      const found: IAutoMovieRigidTransform = read(t);
      assert.ok(
        vclose(found.position, { x, y: 0.25, z: 0 }) &&
    vclose(axis(found, FORWARD), expected),
        `${axes} interpolation at ${t}`,
      );
      assert.ok(vclose(spin(t).position, { x: 0, y: 0.25, z: -x }), `turn about +Y at ${t}`);
    }
  }
  for (const t of [0, 0.5, 1]) {
    const state = sample(t);
    const length: number = Math.hypot(2 - t, 1);
    assert.ok(
      vclose(state.transform.position, position(t + 4)) &&
    vclose(axis(state.transform, UP), { x: (2 - t) / length, y: 1 / length, z: 0 }) &&
    vclose(axis(state.transform, FORWARD), FORWARD) &&
    vclose(state.velocity, { x: 1, y: 0, z: 0 }, TOLERANCE),
      `aim and velocity at ${t}`,
    );
    assert.ok(
      nclose(distance(t), length) && !level(t) && worldLevel(t),
      `distance and level at ${t}`,
    );
  }
  for (const [target, expected] of [
    [{ ...between, share: 1.1 }, "target.share"],
    [{ ...aimed, toward: a }, "target.toward"],
    [{ ...aimed, roll: world(UP, TURN(90)), toward: world({ x: 3, y: 0, z: 0 }) }, "target.roll"],
  ] as const)
    assert.deepEqual(
      captureRefusal(AutoMovieMotionHumanRefusal, () => Frame.prepareAt(context, { target })(0))?.axis,
      expected,
      expected,
    );
}

function world(
  position: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.identity(),
): IAutoMovieMotionFrameTarget {
  return { type: "world", transform: { position, rotation } };
}

function axis(frame: IAutoMovieRigidTransform, axis: IAutoMovieVector3): IAutoMovieVector3 {
  return AutoMovieEngineQuaternion.rotateVector(frame.rotation, axis);
}
