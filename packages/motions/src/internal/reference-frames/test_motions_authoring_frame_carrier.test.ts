import {
  AutoMovieEngineMotionFrame,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionFrameTargetOffset,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformanceAim,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { assert } from "../../../../../test/src/support/unit";

import { captureRefusal } from "../../../../../test/src/features/internal/captureRefusal";
import { humanFixtureBody } from "../../../../../test/src/features/internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/features/internal/motionActionContext";
import { nclose } from "../../../../../test/src/features/internal/nclose";
import { qclose } from "../../../../../test/src/features/internal/qclose";
import { vclose } from "../../../../../test/src/features/internal/vclose";

export async function test_motions_authoring_frame_carrier(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const base: IAutoMovieMotionHumanActionContext<object> = motionActionContext(
    body,
    {},
    { offset: 4 },
  );
  const rest: IAutoMovieMotionHumanPosture = base.entry.posture;
  const yaw: (degrees: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  const omega: number = (TURN * Math.PI) / 180;
  function circling(seconds: number): IAutoMovieMotionHumanPosture {
    return {
      ...rest,
      root: {
        x: RADIUS * Math.cos(RATE * seconds),
        y: rest.root.y,
        z: RADIUS * Math.sin(RATE * seconds),
      },
      yaw: TURN * seconds,
    };
  }
  function circleFrame(seconds: number): IAutoMovieMotionFrameSample {
    const posture: IAutoMovieMotionHumanPosture = circling(seconds);
    return {
      transform: { position: posture.root, rotation: yaw(posture.yaw) },
      velocity: {
        x: -RADIUS * RATE * Math.sin(RATE * seconds),
        y: 0,
        z: RADIUS * RATE * Math.cos(RATE * seconds),
      },
      acceleration: {
        x: -RADIUS * RATE ** 2 * Math.cos(RATE * seconds),
        y: 0,
        z: -RADIUS * RATE ** 2 * Math.sin(RATE * seconds),
      },
      angularVelocity: { x: 0, y: omega, z: 0 },
    };
  }
  const frameSeconds: number[] = [];
  let postureReads: number = 0;
  function carrierPosture(t: number): IAutoMovieMotionHumanPosture {
    ++postureReads;
    return circling(t);
  }
  const context: IAutoMovieMotionHumanActionContext<object> = {
    ...base,
    carrier: {
      name: "walk",
      posture: carrierPosture,
      frame(seconds: number): IAutoMovieMotionFrameSample {
        frameSeconds.push(seconds);
        return circleFrame(seconds);
      },
    },
    beneath: [
      {
        tracks: [
          {
            type: "posture",
            name: "circle",
            slot: 0,
            over: false,
            channels: ["root"],
            driven: ["root"],
            start: 0,
            end: 2,
            read: carrierPosture,
          },
        ],
        inputs: [],
        events: [],
        contacts: [],
        claims: [],
        defaults: [],
        variations: [],
        holds: [],
        wears: [],
        mounts: [],
        drives: [],
        launches: [],
        cues: [],
        weapons: [],
        limits: [],
        forces: [],
        flights: 0,
      },
    ],
  };

  // 1. The root's motion against the circle's and the heading's derivatives.
  const t: number = 0.7;
  const sample: (t: number) => IAutoMovieMotionFrameSample =
    AutoMovieMotionHumanFrame.prepareSample(context, {
      target: { type: "root" },
      delay: 0.2,
    });
  assert.deepEqual([...frameSeconds], [], "carrier reads during preparation");
  const read: IAutoMovieMotionFrameSample = sample(t);
  const earlier: number = 0.35;
  sample(earlier);
  const root: IAutoMovieVector3 = circling(t).root;
  const velocity: IAutoMovieVector3 = {
    x: -RATE * root.z,
    y: 0,
    z: RATE * root.x,
  };
  const acceleration: IAutoMovieVector3 = {
    x: -(RATE ** 2) * root.x,
    y: 0,
    z: -(RATE ** 2) * root.z,
  };
  assert.ok(
    vclose(read.transform.position, root, 1e-12) &&
    qclose(read.transform.rotation, yaw(TURN * t), 1e-12),
    "the root's place is the carrier's",
  );
  assert.ok(
    vclose(read.velocity, velocity, 1e-12) &&
    vclose(read.acceleration, acceleration, 1e-12) &&
    vclose(read.angularVelocity, { x: 0, y: omega, z: 0 }, 1e-12),
    "the root uses the circle's exact derivatives and heading rate",
  );
  assert.ok(
    postureReads === 0 &&
    frameSeconds.length === 2 &&
    nclose(frameSeconds[0]!, t, 1e-12) &&
    nclose(frameSeconds[1]!, earlier, 1e-12),
    "each root sample reads the carrier once at the requested action second",
  );

  // 2. An offset of the root, read absolutely and relative to the root.
  const offset: IAutoMovieRigidTransform = {
    position: { x: 0.1, y: 0.4, z: 0.3 },
    rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(
      25,
    ),
  };
  const target: IAutoMovieMotionFrameTargetOffset = {
    type: "offset",
    of: { type: "root" },
    transform: offset,
  };
  const composed: IAutoMovieRigidTransform =
    AutoMovieMotionHumanFrame.prepareAt(context, { target })(t);
  const angle: number = omega * t;
  const cos: number = Math.cos(angle);
  const sin: number = Math.sin(angle);
  assert.ok(
    vclose(composed.position, {
    x: root.x + offset.position.x * cos + offset.position.z * sin,
    y: root.y + offset.position.y,
    z: root.z - offset.position.x * sin + offset.position.z * cos,
}, 1e-12),
    "an offset is the root composed with it",
  );
  const relative: IAutoMovieRigidTransform =
    AutoMovieMotionHumanFrame.prepareRelative(context, {
      target,
      in: { type: "root" },
    })(t);
  assert.ok(
    vclose(relative.position, offset.position, 1e-12) &&
    qclose(relative.rotation, offset.rotation, 1e-12),
    "an offset read relative to its base is itself",
  );

  // 3. A timed aim takes the stencil even when the action has a carrier.
  let aimPreparations: number = 0;
  const aimSeconds: number[] = [];
  const surface: (t: number) => IAutoMovieMotionFrameSample =
    AutoMovieMotionHumanFrame.prepareSample(
      {
        ...context,
        prepareAim(): ReturnType<typeof context.prepareAim> {
          ++aimPreparations;
          return (film: number): IAutoMovieMotionHumanPerformanceAim.IResult => {
            aimSeconds.push(film);
            return {
              point: circling(film - context.offset).root,
              normal: { x: 0, y: 1, z: 0 },
            };
          };
        },
      },
      {
        target: {
          type: "surfacePatch",
          of: { kind: "point", frame: "world", at: rest.root },
          placement: { type: "offset", up: 0, out: 0 },
        },
      },
    );
  assert.deepEqual(aimSeconds.length, 0, "aim samples during preparation");
  const fallback: IAutoMovieMotionFrameSample = surface(t);
  surface(earlier);
  const h: number = AutoMovieEngineMotionFrame.STEP;
  assert.ok(
    vclose(fallback.transform.position, root, 1e-12) &&
    vclose(fallback.velocity, velocity, h ** 2 * RADIUS * RATE ** 3) &&
    vclose(fallback.acceleration, acceleration, h ** 2 * RADIUS * RATE ** 4) &&
    vclose(fallback.angularVelocity, { x: 0, y: 0, z: 0 }, 1e-12),
    "the timed patch follows the circle within central-difference error",
  );
  const film: number = context.offset + t;
  const earlierFilm: number = context.offset + earlier;
  const stencil: readonly number[] = [
    film,
    film - h,
    film + h,
    earlierFilm,
    earlierFilm - h,
    earlierFilm + h,
  ];
  assert.ok(
    aimPreparations === 1 &&
    frameSeconds.length === 2 &&
    aimSeconds.length === stencil.length &&
    stencil.every((time: number, i: number): boolean => nclose(aimSeconds[i]!, time, 1e-12)),
    "both stencils reuse one aim preparation and read center first",
  );

  // 4. The default place ahead of the performer.
  const ahead: IAutoMovieRigidTransform =
    AutoMovieMotionHumanFrame.prepareAt(base, {
      target: { type: "place", name: "ahead" },
    })(0);
  const { stature, upperArm, forearm } = body.measure;
  assert.ok(
    vclose(ahead.position, {
    x: rest.root.x,
    y: 0.72 * stature,
    z: rest.root.z + 0.8 * (upperArm + forearm),
}, 1e-12) &&
    vclose(AutoMovieEngineQuaternion.rotateVector(ahead.rotation, {
        x: 0,
        y: 1,
        z: 0,
    }), { x: 0, y: 0, z: -1 }, 1e-12),
    "the place `ahead` is its point, its normal +Y",
  );

  // 5. A held prop no hand holds.
  const held: (t: number) => IAutoMovieRigidTransform =
    AutoMovieMotionHumanFrame.prepareAt(base, {
      target: { type: "held", prop: "cup" },
    });
  assert.ok(
    captureRefusal(AutoMovieMotionHumanRefusal, () => held(0))?.axis ===
    "target.prop",
    "a prop no hand holds is refused",
  );
  // A shoulder key reads the same carried upper-arm joint and chest axes.
  const shoulder = AutoMovieMotionHumanFrame.prepareAt(context, {
    target: { type: "place", name: "shoulder", side: "right" },
  });
  const joint = AutoMovieMotionHumanFrame.prepareAt(context, {
    target: { type: "link", link: "rightUpperArm" },
  });
  const chest = AutoMovieMotionHumanFrame.prepareAt(context, {
    target: { type: "link", link: "chest" },
  });
  for (const time of [0, 0.5, 1]) {
    const shown: IAutoMovieRigidTransform = shoulder(time);
    assert.ok(
      vclose(shown.position, joint(time).position) &&
    qclose(shown.rotation, chest(time).rotation, 1e-6),
      `shoulder key in the carried chest at ${time}`,
    );
  }
}

/** The circle the carrier's root travels, metres. */
const RADIUS: number = 1;

/** Its angular rate on that circle, radians per second. */
const RATE: number = 2;

/** The carrier's heading rate, degrees per second. */
const TURN: number = 40;
