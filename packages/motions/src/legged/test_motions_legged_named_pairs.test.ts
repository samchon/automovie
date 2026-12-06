import {
  AutoMovieEngineEntity,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMotionTrajectoryPlanner,
} from "@automovie/engine";
import type {
  IAutoMovieArticulatedRig,
  IAutoMovieEntity,
  IAutoMovieGaitTable,
  IAutoMovieJointSpherical,
  IAutoMovieMotionLegged,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionLegged } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { vclose } from "../../../../test/src/features/internal/vclose";

type Pair = "front" | "middle" | "rear";
type Foot = `${"left" | "right"}-${Pair}`;
type Link = "chassis" | Foot | `${Foot}-mount` | `${Foot}-knee`;

const LIMBS: readonly IAutoMovieGaitTable.ILimb<Foot, Pair>[] = [
  { effector: "left-front", pair: "front", side: "left" },
  { effector: "right-front", pair: "front", side: "right" },
  { effector: "left-middle", pair: "middle", side: "left" },
  { effector: "right-middle", pair: "middle", side: "right" },
  { effector: "left-rear", pair: "rear", side: "left" },
  { effector: "right-rear", pair: "rear", side: "right" },
];
const FIRST_TRIPOD: readonly Foot[] = [
  "left-front",
  "right-middle",
  "left-rear",
];
const ROTATION: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const BALL: IAutoMovieJointSpherical = {
  type: "spherical",
  axes: {
    flexion: { x: 1, y: 0, z: 0 },
    abduction: { x: 0, y: 0, z: 1 },
    twist: { x: 0, y: 1, z: 0 },
  },
  limit: { type: "free" },
};

/**
 * Move a six-legged rig with authored pair names through an alternating tripod.
 *
 * Scenarios:
 *
 * 1. The three feet in each tripod bear on alternating half-strides.
 * 2. A joint-limited knee keeps its sole planted just after touchdown and in
 *    shuffled reads across the stance.
 * 3. A named pair supplies its own contact duty, and an impossible duty or an
 *    empty limb table refuses.
 *
 * @see https://pubmed.ncbi.nlm.nih.gov/5321575/ Wilson, Insect walking (1966).
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the articulated rig, distinct pairs, gait and displayed contacts.
 * @evidence contracts/development/testing.md#behavioral-verification Plans and moves a typed in-memory rig through the public commands, then reads its posed effectors. A constrained knee also reads its prepared track out of order.
 * @evidence contracts/development/testing.md#independent-expectations Wilson's alternating tripod fixes the three supports in each half-turn, a planted contact has one world position, and each authored duration divided by the stride gives its duty.
 */
export function test_motions_legged_named_pairs(): void {
  const path = AutoMovieEngineMotionTrajectoryPlanner.plan({
    start: { x: 0, z: 0, heading: 0 },
    legs: [{ kind: "straight", length: 1 }],
    cruise: 0.25,
    startSpeed: 0.25,
    endSpeed: 0.25,
  });
  if (!path.success) throw new Error(path.reason);

  const gait: IAutoMovieGaitTable.IGait<Foot, Pair> = {
    rows: [{ speed: 0.25, stride: 1, deviation: 0, stance: 0.5 }],
    phases: {
      "left-front": 0,
      "right-front": 0.5,
      "left-middle": 0.5,
      "right-middle": 0,
      "left-rear": 0,
      "right-rear": 0.5,
    },
    bob: 0,
    nod: { range: 0, timing: "bob" },
    fold: { front: 0, middle: 0, rear: 0 },
    lift: { front: 0.1, middle: 0.12, rear: 0.1 },
  };
  const table: IAutoMovieGaitTable<"tripod", Foot, Pair> = {
    limbs: LIMBS,
    order: ["tripod"],
    gaits: { tripod: gait },
    reference: 0.46,
    scaling: "absolute",
    hysteresis: 0,
    follow: { front: 0, middle: 0, rear: 0 },
  };
  const props: IAutoMovieMotionLegged.IMove<"tripod", Foot, Link, Pair> = {
    table,
    body: { withers: 0.46, hip: 0.46 },
    trajectory: path.plan,
    entity: fixture(),
  };
  const moved = AutoMovieMotionLegged.move(props);
  if (!moved.success) throw new Error(moved.reason);
  const rig: IAutoMovieEntity.IPrepared<Link> = AutoMovieEngineEntity.prepare(
    props.entity,
  );
  const tolerance: number = AutoMovieEngineFilmTolerance.REFINEMENT;

  for (const [start, planted] of [
    [1, FIRST_TRIPOD],
    [
      1.5,
      LIMBS.map(({ effector }): Foot => effector).filter(
        (foot: Foot): boolean => !FIRST_TRIPOD.includes(foot),
      ),
    ],
  ] as const) {
    for (const time of [start, start + 0.125, start + 0.25, start + 0.375])
      TestValidator.equals(
        `the three support feet at ${time}`,
        moved.footfalls.stances
          .filter(({ start, end }): boolean => start <= time && time < end)
          .map(({ effector }): Foot => effector)
          .sort((a, b): number => (a < b ? -1 : a > b ? 1 : 0)),
        [...planted].sort((a, b): number => (a < b ? -1 : a > b ? 1 : 0)),
      );
    const first = rig.pose(moved.plan.pose(start + 0.125));
    const last = rig.pose(moved.plan.pose(start + 0.375));
    for (const foot of planted) {
      const a: IAutoMovieVector3 = first.effectors[foot]!.position;
      const b: IAutoMovieVector3 = last.effectors[foot]!.position;
      TestValidator.predicate(
        `${foot} stays on the floor`,
        Math.abs(a.y) < tolerance,
      );
      TestValidator.predicate(
        `${foot} stays at its plant while the chassis advances`,
        Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < tolerance,
      );
    }
    const middle = rig.pose(moved.plan.pose(start + 0.25));
    const lifted: Foot = start === 1 ? "left-middle" : "right-middle";
    TestValidator.predicate(
      `${lifted} clears the ground in the same displayed pose`,
      middle.effectors[lifted]!.position.y > 0.04,
    );
  }

  const constrained: IAutoMovieEntity<Link> = fixture("right-middle-knee");
  const fitted = AutoMovieMotionLegged.move({ ...props, entity: constrained });
  if (!fitted.success) throw new Error(fitted.reason);
  const posed = AutoMovieEngineEntity.prepare(constrained);
  const sole = (time: number): IAutoMovieVector3 =>
    posed.pose(fitted.plan.pose(time)).effectors["right-middle"]!.position;
  const planted: IAutoMovieVector3 = sole(1.25);
  for (const time of [1.437, 1.02, 1.25, 1.111]) {
    const point: IAutoMovieVector3 = sole(time);
    TestValidator.predicate(
      `the constrained sole stays planted in a shuffled read at ${time}`,
      Math.abs(point.y) <= AutoMovieEngineFilmTolerance.RIGID &&
        vclose(point, planted, AutoMovieEngineFilmTolerance.SLIP),
    );
  }
  TestValidator.predicate(
    "the fitted midpoint replays after out-of-order reads",
    vclose(sole(1.25), planted, tolerance),
  );

  const wait = (seconds: number): ReturnType<typeof AutoMovieMotionLegged.plan> =>
    AutoMovieMotionLegged.plan({
      ...props,
      table: {
        ...table,
        gaits: {
          tripod: {
            ...gait,
            rows: [{ ...gait.rows[0]!, stances: { middle: seconds } }],
          },
        },
      },
    });
  const planned = wait(0.625);
  if (!planned.success) throw new Error(planned.reason);
  for (const footfall of planned.value.strides[1]!.footfalls)
    TestValidator.equals(
      `the authored contact duty for ${footfall.effector}`,
      footfall.duty,
      footfall.effector.endsWith("-middle") ? 0.625 : 0.5,
    );
  const refused = wait(1);
  TestValidator.predicate(
    "a named pair's stance must leave time to swing",
    !refused.success &&
      refused.axis === "table.gaits.tripod.rows[0].stances.middle",
  );
  const empty = AutoMovieMotionLegged.plan({
    ...props,
    table: { ...table, limbs: [] },
  });
  TestValidator.predicate(
    "a table without planting effectors refuses",
    !empty.success && empty.axis === "table.limbs",
  );
}

function fixture(constrained?: Link): IAutoMovieEntity<Link> {
  const bones: IAutoMovieArticulatedRig.IBone<Link>[] = [
    {
      bone: "chassis",
      parent: null,
      rest: at(0, 0, 0),
      joint: { type: "fixed" },
    },
  ];
  const effectors: IAutoMovieEntity<Link>["effectors"] = [];
  for (const { effector, pair, side } of LIMBS) {
    const mount: Link = `${effector}-mount`;
    const knee: Link = `${effector}-knee`;
    const x: number = side === "left" ? 0.18 : -0.18;
    const z: number = pair === "front" ? 0.28 : pair === "rear" ? -0.28 : 0;
    bones.push(
      { bone: mount, parent: "chassis", rest: at(x, 0.46, z), joint: BALL },
      {
        bone: knee,
        parent: mount,
        rest: at(0, -0.24, 0.14),
        joint: knee === constrained
          ? {
              ...BALL,
              limit: { type: "cone", swing: 120, twist: { min: -90, max: 90 } },
            }
          : BALL,
      },
      { bone: effector, parent: knee, rest: at(0, -0.22, -0.14), joint: BALL },
    );
    effectors.push({
      id: effector,
      kind: "foot",
      side,
      link: effector,
      chain: [mount, knee, effector],
      contact: { position: { x: 0, y: 0, z: 0 }, rotation: ROTATION },
    });
  }
  return {
    id: "tripod",
    profile: null,
    rig: { id: "tripod", bones },
    bodies: [],
    sites: [],
    slots: [],
    effectors,
  };
}

function at(x: number, y: number, z: number): IAutoMovieTransform {
  return {
    translation: { x, y, z },
    rotation: ROTATION,
    scale: { x: 1, y: 1, z: 1 },
  };
}
