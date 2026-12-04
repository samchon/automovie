import { AutoMovieEngineEntity } from "@automovie/engine";
import type {
  IAutoMovieArticulatedRig,
  IAutoMovieEntity,
  IAutoMovieMotionEntityPlan,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionMachine } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { fixtureEntities } from "../../internal/fixtureEntities";
import { nclose } from "../../internal/nclose";
import { qclose } from "../../internal/qclose";
import { vclose } from "../../internal/vclose";

/**
 * Pin the placed machines' actor stops and geared clock cues.
 *
 * Scenarios:
 *
 * 1. The drawbridge, engine and wheel each drive their selected leader only.
 * 2. The wheel's gondola is level at its boarding stop.
 * 3. A drawbridge over its stop refuses, while the stop itself admits.
 * 4. The clock holds between steps and publishes each settled tick.
 */
export function test_motions_entity_machine_plans(): void {
  mechanismPlans();
  handlingPlans();
}

function mechanismPlans(): void {
  const { ORIGIN } = fixtureEntities;
  const stroke = {
    start: 2,
    from: 0,
    to: 60,
    rate: 30,
    acceleration: 20,
    jerk: 40,
  };
  const crank = turntable<"piston">("engine", {
    bone: "piston",
    parent: "frame",
    rest: rest(0, 0, 0),
    joint: {
      type: "prismatic",
      axis: { x: 0, y: 0, z: 1 },
      limit: { type: "range", min: -0.45, max: 0 },
      coupling: { type: "crankSlider", leader: "spindle", crank: 0.2, rod: 1 },
    },
  });
  const axle: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
  const wheel = turntable<"gondola">(
    "wheel",
    {
      bone: "gondola",
      parent: "spindle",
      rest: rest(0, 0, 2),
      joint: {
        type: "continuous",
        axis: axle,
        coupling: { type: "ratio", leader: "spindle", ratio: -1 },
      },
    },
    axle,
  );
  const bridge = AutoMovieMotionMachine.drawbridge({
    entity: fixtureEntities.door(),
    placement: ORIGIN,
    motor: "leaf",
    stroke: { ...stroke, to: 110 },
  });
  const engine = AutoMovieMotionMachine.crankSlider({
    entity: crank,
    placement: ORIGIN,
    motor: "spindle",
    stroke: { ...stroke, to: 360 },
  });
  const ride = AutoMovieMotionMachine.ferrisWheel({
    entity: wheel,
    placement: ORIGIN,
    motor: "spindle",
    stroke,
  });
  if (!bridge.success || !engine.success || !ride.success)
    throw new Error("The authored strokes should admit.");
  for (const row of [
    { plan: bridge.plan, motor: "leaf", stop: 110 },
    { plan: engine.plan, motor: "spindle", stop: 360 },
    { plan: ride.plan, motor: "spindle", stop: 60 },
  ] as const) {
    const plan: IAutoMovieMotionEntityPlan = row.plan;
    TestValidator.equals("departure and arrival cues", plan.instants, [
      { name: "depart", time: 2 },
      { name: "arrive", time: plan.end },
    ]);
    TestValidator.predicate("drive holds at the stop and before departure", () =>
      [plan.end + 1, 1, plan.end + 1].every((t: number): boolean => {
        const values = plan.pose(t).travels;
        return (
          Object.keys(values).length === 1 &&
          nclose(values[row.motor]!, t === 1 ? 0 : row.stop, 1e-9)
        );
      }),
    );
  }
  const gondola = AutoMovieEngineEntity.prepareReader(ride.plan).link(
    "gondola",
  );
  TestValidator.predicate("level gondola at the boarding stop", () =>
    qclose(gondola(ride.plan.end).rotation, ORIGIN.rotation, 1e-9),
  );

  const tooFar = AutoMovieMotionMachine.drawbridge({
    entity: fixtureEntities.door(),
    placement: ORIGIN,
    motor: "leaf",
    stroke: { ...stroke, to: 110.01 },
  });
  TestValidator.predicate("hinge stop refuses the overrun", () =>
    !tooFar.success && tooFar.axis === "tracks",
  );

  const clock = AutoMovieMotionMachine.clock({
    entity: fixtureEntities.turntable(),
    placement: ORIGIN,
    motor: "spindle",
    ticks: [
      { start: 10, end: 10.1, from: 0, to: 6 },
      { start: 11, end: 11.1, from: 6, to: 12 },
    ],
  });
  if (!clock.success) throw new Error(clock.reason);
  TestValidator.equals("settled tick cues", clock.plan.instants, [
    { name: "tick1", time: 10.1 },
    { name: "tick2", time: 11.1 },
  ]);
  TestValidator.predicate("the hand holds between six-degree steps", () =>
    nclose(clock.plan.pose(10.8).travels.spindle!, 6, 1e-9) &&
    nclose(clock.plan.pose(12).travels.spindle!, 12, 1e-9),
  );
}

/**
 * Pin staged load custody through both machine handling entries.
 *
 * Scenarios:
 *
 * 1. The load holds until grip, follows the lift and traverse, then holds at release.
 * 2. The load's offset stays fixed with shuffled and repeated reads.
 * 3. A discontinuous drive refuses instead of publishing a payload plan.
 */
function handlingPlans(): void {
  const { ORIGIN } = fixtureEntities;
  const rig: IAutoMovieEntity<"base" | "hoist" | "trolley"> = {
    id: "gantry",
    profile: null,
    rig: {
      id: "gantry",
      bones: [
        {
          bone: "base",
          parent: null,
          rest: rest(0, 0, 0),
          joint: { type: "fixed" },
        },
        {
          bone: "trolley",
          parent: "base",
          rest: rest(0, 0, 0),
          joint: {
            type: "prismatic",
            axis: { x: 1, y: 0, z: 0 },
            limit: { type: "range", min: 0, max: 2 },
          },
        },
        {
          bone: "hoist",
          parent: "trolley",
          rest: rest(0, 0, 0),
          joint: {
            type: "prismatic",
            axis: { x: 0, y: 1, z: 0 },
            limit: { type: "range", min: 0, max: 3 },
          },
        },
      ],
    },
    bodies: [],
    sites: [],
    slots: [],
    effectors: [],
  };
  const props: AutoMovieMotionMachine.IHandling<"base" | "hoist" | "trolley", "root"> = {
    entity: rig,
    placement: ORIGIN,
    load: {
      id: "load",
      profile: null,
      rig: {
        id: "load",
        bones: [
          {
            bone: "root",
            parent: null,
            rest: rest(0, 0, 0),
            joint: { type: "fixed" },
          },
        ],
      },
      bodies: [],
      sites: [],
      slots: [],
      effectors: [],
    },
    loadPlacement: {
      ...ORIGIN,
      position: { x: 0.25, y: 0.75, z: 0 },
    },
    holder: "hoist",
    start: 1,
    approach: { end: 2, moves: [{ link: "hoist", from: 0, to: 1 }] },
    carry: [
      { end: 3, moves: [{ link: "hoist", from: 1, to: 3 }] },
      { end: 4, moves: [{ link: "trolley", from: 0, to: 2 }] },
      { end: 5, moves: [{ link: "hoist", from: 3, to: 1 }] },
    ],
    retreat: {
      end: 6,
      moves: [
        { link: "hoist", from: 1, to: 0 },
        { link: "trolley", from: 2, to: 0 },
      ],
    },
  };
  for (const author of [
    AutoMovieMotionMachine.pickAndPlace,
    AutoMovieMotionMachine.crane,
  ]) {
    const result = author(props);
    if (!result.success) throw new Error(result.fix);
    const { machine, load } = result.value;
    for (const plan of [machine, load])
      TestValidator.equals("grip and release cues", plan.instants, [
        { name: "grip", time: 2 },
        { name: "release", time: 5 },
      ]);
    for (const [t, x, y] of [
      [6, 2.25, 0.75],
      [1, 0.25, 0.75],
      [3, 0.25, 2.75],
      [4, 2.25, 2.75],
      [5, 2.25, 0.75],
      [2, 0.25, 0.75],
      [3, 0.25, 2.75],
    ] as const)
      TestValidator.predicate(`load placement at ${t} s`, () =>
        vclose(load.pose(t).root.position, { x, y, z: 0 }, 1e-9),
      );
    TestValidator.predicate("the empty machine retreats without its load", () =>
      nclose(machine.pose(6).travels.trolley!, 0, 1e-9),
    );
  }
  const disconnected = AutoMovieMotionMachine.pickAndPlace({
    ...props,
    retreat: { end: 6, moves: [{ link: "hoist", from: 2, to: 0 }] },
  });
  TestValidator.predicate("a retreat that skips the release key refuses", () =>
    !disconnected.success && disconnected.axis === "tracks[4].profile",
  );
}

/** A rest frame with an identity orientation and scale. */
function rest(x: number, y: number, z: number): IAutoMovieTransform {
  return {
    translation: { x, y, z },
    rotation: fixtureEntities.ORIGIN.rotation,
    scale: { x: 1, y: 1, z: 1 },
  };
}

/** Mount a follower on the synthetic continuous motor. */
function turntable<Follower extends string>(
  id: string,
  follower: IAutoMovieArticulatedRig.IBone<"frame" | "spindle" | Follower>,
  axis: IAutoMovieVector3 = { x: 0, y: 1, z: 0 },
): IAutoMovieEntity<"frame" | "spindle" | Follower> {
  const entity = fixtureEntities.turntable();
  return {
    ...entity,
    id,
    rig: {
      id,
      bones: [
        ...entity.rig.bones.map(
          (bone): IAutoMovieArticulatedRig.IBone<"frame" | "spindle"> =>
            bone.bone === "spindle"
              ? { ...bone, joint: { type: "continuous", axis } }
              : bone,
        ),
        follower,
      ],
    },
  };
}
