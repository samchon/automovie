import type * as Geometry from "@automovie/geometry";
import type {
  IAutoMovieResolvedRig,
  IAutoMovieStagedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";
import type * as Physics from "@automovie/physics";
import assert from "node:assert/strict";

import type { IMotionWorkload } from "../IMotionWorkload.ts";
import { digest } from "../internal/digest.ts";
import { measure } from "../internal/measure.ts";

interface ISource {
  readonly geometry: typeof Geometry;
  readonly physics: typeof Physics;
}

type IBody = Physics.AutoMoviePhysicsLooseSimulation.IBody;
type IProps = Physics.AutoMoviePhysicsLooseSimulation.IProps;
type ISimulated = Physics.AutoMoviePhysicsLooseSimulation.ISimulated;
type IState = Physics.AutoMoviePhysicsLooseSimulation.IState;

/** Seconds in which the stacks come to rest, and those after the last box is pushed. */
const SETTLE = 2;
const WAKE = 1;

/** Half the edge of a box, metres, and its mass, kilograms. */
const HALF = 0.2;
const MASS = 1;

/** Metres a second at which the last box is pushed. */
const PUSH: readonly [number, number, number] = [2.5, 0.5, -1.5];

/** Stacks of boxes that come to rest and are then woken by a push. */
export const settlingBoxes: IMotionWorkload<ISource> = {
  name: "settling-boxes",
  inputs: [{ count: ["12", "48"] }],
  load: (read: IMotionWorkload.IRead): ISource => ({
    geometry: read<typeof Geometry>("@automovie/geometry"),
    physics: read<typeof Physics>("@automovie/physics"),
  }),
  async run(
    { geometry, physics }: ISource,
    { input, seed, report }: IMotionWorkload.ITrial,
  ): Promise<void> {
    const count: number = Number(input.count);
    const columns: number = Math.max(1, Math.ceil(Math.sqrt(count / 3)));
    const boxes: IBody[] = Array.from({ length: count }, (
      _: unknown,
      body: number,
    ): IBody => box(body));
    const start: IState[] = boxes.map(({ body }: IBody): IState => {
      const layer: number = Math.floor(body / (columns * columns));
      const inLayer: number = body % (columns * columns);
      const jitter: number = (geometry.AutoMovieGeometryMath.seededValue(seed, body) - 0.5) * 0.01;
      return {
        part: { body, link: null, loose: null },
        places: Float64Array.of(
          inLayer % columns * (HALF * 2.5) + jitter,
          HALF + 0.02 + layer * (HALF * 2.05),
          Math.floor(inLayer / columns) * (HALF * 2.5) - jitter,
          0, 0, 0, 1,
        ),
        speeds: new Float64Array(6),
        rest: null,
        memory: new Float64Array(0),
      };
    });
    const setup: IProps = {
      bodies: boxes,
      led: [floor(count)],
      holds: [],
      contacts: [],
      changes: [],
      laws: [],
      gravity: { x: 0, y: -9.81, z: 0 },
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      interval: { start: 0, end: SETTLE },
      start,
      most: Number.MAX_SAFE_INTEGER,
    };
    const settle = measure((): ISimulated => physics.AutoMoviePhysicsLooseSimulation.simulate(setup).value);
    const wake = measure((): ISimulated => physics.AutoMoviePhysicsLooseSimulation.simulate({
      ...setup,
      interval: { start: SETTLE, end: SETTLE + WAKE },
      start: settle.value.end.map((state: IState): IState =>
        state.part.body === count - 1 ? { ...state, speeds: Float64Array.of(...PUSH, 0, 0, 0) } : state),
    }).value);
    assert.equal(wake.value.end.length, count);
    report({
      outcome: "measured",
      inputHash: digest({ setup, WAKE, PUSH }),
      outputHash: digest(wake.value.end.map(({ places }: IState): number[] => [...places])),
      settle: settle.timing,
      wake: wake.timing,
    });
  },
  required: () => ["outputHash", "settle", "wake"],
};

/** A free box. */
function box(body: number): IBody {
  const moment: number = 2 * MASS * HALF * HALF / 3;
  const centre: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  return {
    body,
    loose: [],
    pieces: null,
    shape: [
      {
        second: 0,
        centre,
        inertia: Float64Array.of(moment, moment, moment, 0, 0, 0),
        inner: centre,
      },
    ],
    rig: rigOf({
      id: "root",
      solids: [
        {
          kind: "box",
          id: "box",
          material: "wood",
          halfExtents: { x: HALF, y: HALF, z: HALF },
          transform: { position: centre, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        },
      ],
      mass: {
        mass: MASS,
        centre,
        moments: { x: moment, y: moment, z: moment },
        products: centre,
      },
    }),
  };
}

/** A rig of one link. */
function rigOf(
  link: IAutoMovieResolvedRig["rig"]["links"][number],
): IAutoMovieResolvedRig {
  return {
    rig: { type: "rig", id: "box", links: [link], materials: [WOOD] },
    digest: "box",
    links: [
      { id: link.id, parent: -1, last: 0, joint: -1, first: -1, count: 0 },
    ],
    coordinates: [],
    sites: [],
    shares: [],
    couplings: [],
    ends: [],
    carriers: [],
    symmetries: [],
    mass: null,
  };
}

/** The floor, whose upper side is at zero. */
function floor(body: number): Physics.AutoMoviePhysicsLooseSimulation.ILed {
  return {
    body,
    link: 0,
    material: WOOD,
    solid: {
      kind: "box",
      id: "floor",
      material: "wood",
      halfExtents: { x: 30, y: 0.5, z: 30 },
      transform: {
        position: { x: 0, y: -0.5, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    },
    move: {
      place: still("place", [0, 0, 0]),
      attitude: still("attitude", [0, 0, 0, 1]),
    },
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
    times: Float64Array.of(0, SETTLE + WAKE),
    coefficients: Float64Array.from(
      values.flatMap((value: number): number[] => [value, 0, 0, 0]),
    ),
  };
}

const WOOD: NonNullable<IAutoMovieResolvedRig["rig"]["materials"]>[number] = {
  id: "wood",
  friction: 0.7,
  restitution: 0,
};
