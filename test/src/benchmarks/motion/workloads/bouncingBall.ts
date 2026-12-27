import type {
  IAutoMovieQuaternion,
  IAutoMovieStagedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";
import type * as Physics from "@automovie/physics";

import type { IMotionEvent } from "../IMotionEvent.ts";
import type { IMotionWorkload } from "../IMotionWorkload.ts";
import { compareEvents } from "../internal/compareEvents.ts";
import { digest } from "../internal/digest.ts";
import { measure } from "../internal/measure.ts";

interface ISource {
  readonly physics: typeof Physics;
}

type IProps = Physics.AutoMoviePhysicsFlight.IProps;
type ITouched = Physics.AutoMoviePhysicsFlight.ITouched;

/** Metres of the radius of the ball and from the floor to its middle at first, its mass, and how long it is followed. */
const RADIUS = 0.1;
const HEIGHT = 1.32625;
const MASS = 0.6;
const SECONDS = 4;

/** Metres a second at which it goes aside, over a floor without friction. */
const DRIFT = 0.4;

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const UPRIGHT: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/** A ball that falls on a floor and bounces until it lies, by the share of its speed that each bounce keeps. */
export const bouncingBall: IMotionWorkload<ISource> = {
  name: "bouncing-ball",
  inputs: [{ rebound: ["0.5", "0.8"] }],
  load: (read: IMotionWorkload.IRead): ISource => ({
    physics: read<typeof Physics>("@automovie/physics"),
  }),
  async run(
    { physics }: ISource,
    { input, report }: IMotionWorkload.ITrial,
  ): Promise<void> {
    const setup: IProps = fall(Number(input.rebound));
    const flight = measure(() => physics.AutoMoviePhysicsFlight.fly(setup).value);
    report({
      outcome: "measured",
      inputHash: digest(setup),
      events: flight.value.touches.map(({ second }: ITouched): IMotionEvent =>
        ({ second, kind: "impact", subject: "ball", counterpart: "floor" })),
      flight: flight.timing,
    });
  },
  required: () => ["events", "flight"],
  compare: compareEvents,
};

/** Let go of the ball above the floor. */
function fall(rebound: number): IProps {
  const moment: number = 0.4 * MASS * RADIUS * RADIUS;
  return {
    body: {
      body: 0,
      mass: MASS,
      shape: [
        {
          second: 0,
          centre: ORIGIN,
          inertia: Float64Array.of(moment, moment, moment, 0, 0, 0),
          inner: ORIGIN,
        },
      ],
      solids: [
        {
          kind: "sphere",
          id: "ball",
          material: "rubber",
          radius: RADIUS,
          transform: { position: ORIGIN, rotation: UPRIGHT },
        },
      ],
    },
    gravity: { x: 0, y: -9.81, z: 0 },
    tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
    interval: { start: 0, end: SECONDS },
    start: {
      place: { x: 0, y: HEIGHT, z: 0 },
      attitude: UPRIGHT,
      velocity: { x: DRIFT, y: 0, z: 0 },
      turning: ORIGIN,
    },
    wishes: [],
    outside: null,
    solids: [
      {
        body: 1,
        link: 0,
        solid: {
          kind: "box",
          id: "floor",
          material: "stone",
          halfExtents: { x: 30, y: 0.5, z: 30 },
          transform: { position: { x: 0, y: -0.5, z: 0 }, rotation: UPRIGHT },
        },
        place: still("place", [0, 0, 0]),
        attitude: still("attitude", [0, 0, 0, 1]),
        keeps: true,
        response: {
          friction: 0,
          restitution: rebound,
          stated: true,
          compliance: null,
        },
        resists: null,
        rolling: 0,
      },
    ],
  };
}

/** A curve that keeps its values. */
function still(
  kind: IAutoMovieStagedCurve["kind"],
  values: readonly number[],
): IAutoMovieStagedCurve {
  return {
    kind,
    width: values.length as IAutoMovieStagedCurve["width"],
    times: Float64Array.of(0, SECONDS),
    coefficients: Float64Array.from(
      values.flatMap((value: number): number[] => [value, 0, 0, 0]),
    ),
  };
}
