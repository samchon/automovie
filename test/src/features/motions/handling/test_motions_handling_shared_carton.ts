import {
  AutoMovieArchetypeBox,
  AutoMovieArchetypeTable,
} from "@automovie/archetypes";
import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanSharedCarry,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanSharedCarry,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { FamilyCaseKit } from "../../../../../packages/motions/src/executable/cases/FamilyCaseKit";
import { HumanPropFrame } from "../../../../../packages/motions/src/perform/internal/HumanPropFrame";
import { HumanFoot } from "../../../../../packages/motions/src/posture/internal/HumanFoot";
import { HumanHand } from "../../../../../packages/motions/src/posture/internal/HumanHand";
import { nclose } from "../../internal/nclose";

const BENCH_HEIGHT = 0.9;
const SEED = "joint-approach-by-role";

/**
 * Two actors carry one real carton across a workbench, open one hand after it
 * settles, and continue with an ordinary pickup, socket mount or launch of that
 * carton.
 *
 * Scenarios:
 *
 * 1. The first hand grips its rail while the other is still approaching.
 * 2. Both hands keep their own rails through the lift and shallow turn.
 * 3. The carton settles on the bench before either release, stays there as one
 *    hand leaves, and remains on the bench after both hands open.
 * 4. Later ordinary pickup, mounting, and launch each take back custody.
 * 5. The same roles walk to a second bench. Unreachable, duplicate, and
 *    unsupported setups refuse.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the late grip, grounded rigid turn, finite bench, one-sided release, and the subsequent ordinary grip, mount and launch.
 * @evidence contracts/development/testing.md#behavioral-verification Uses the stock shared-carry API, real capsule rails, two timed roles and the finite workbench. Reads prepared cue instants and actual displayed hands and carton, then runs an ordinary pickup, receiver mount and launch with that same prop.
 * @evidence contracts/development/testing.md#independent-expectations The authored second wait differs by 0.78 seconds, and the settled frame is 24 mm forward and turned 1.5 degrees. The four bottom corners lie on the 0.9 m horizontal workbench. The 400 ms release separation and subsequent lift, receiver frame, and flight expose which custody rule supplies the displayed prop.
 */
export function test_motions_handling_shared_carton(): void {
  const { body } = FamilyCaseKit.body("m-average");
  function actor(subject: string, x: number): IAutoMovieMotionHumanPerformer {
    return {
      subject,
      body,
      at: { x, y: 0, z: 0 },
      yaw: 0,
      proficiency: { type: "level", level: "trained" },
    };
  }
  const first = actor("first", -0.57);
  const second = actor("second", 0.57);
  const carton = AutoMovieMotionHumanObject.prop(
    "carton",
    AutoMovieArchetypeBox.create({
      width: 0.43,
      height: 0.33,
      depth: 0.36,
      sideHandles: true,
    }),
    { at: { x: 0, y: BENCH_HEIGHT, z: 0.37 }, yaw: 0 },
  );
  const bench = AutoMovieMotionHumanObject.prop(
    "bench",
    AutoMovieArchetypeTable.create({ kind: "workbench", height: BENCH_HEIGHT }),
    { at: { x: 0, y: 0, z: 0.37 }, yaw: 0, fixed: true },
  );
  const support = { prop: bench, point: "top" };
  const rest: IAutoMovieRigidTransform = {
    position: { x: 0, y: BENCH_HEIGHT, z: 0.394 },
    rotation: AutoMovieEngineQuaternion.fromAxisAngle(
      { x: 0, y: 1, z: 0 },
      1.5,
    ),
  };
  const input: IAutoMovieMotionHumanSharedCarry.IStage = {
    id: "checkout",
    seed: SEED,
    prop: carton,
    start: support,
    end: support,
    trajectory: { duration: 0.8, rise: 0.034, to: rest },
    carriers: [
      {
        performer: first,
        hand: "left",
        handle: "right",
        wait: 0.4,
        releaseAfter: 0.08,
      },
      {
        performer: second,
        hand: "right",
        handle: "left",
        wait: 1.18,
        releaseAfter: 0.48,
      },
    ],
  };
  const staged = AutoMovieMotionHumanSharedCarry.stage(input);
  const pickup = staged.chains[1]
    .stand({ hold: 0.25 })
    .pickUp(
      { prop: "carton", handle: "left", hand: "right", lift: 0.06 },
      "takeAgain",
    );
  function rehearse(
    episodes: readonly IAutoMovieMotionHumanSharedCarry.IPreparedEpisode[],
    continuation = pickup.stand({ hold: 0.2 }),
  ): AutoMovieMotionHumanPerformance {
    return new AutoMovieMotionHumanPerformance({
      seed: SEED,
      performers: [first, second],
      props: [carton, bench],
      laws: [staged.law],
      sharedCarry: episodes,
      composition: staged.chains[0].with(continuation).node,
    });
  }
  const film = rehearse([staged.episode]);
  refuses(() => rehearse([staged.episode, staged.episode]));
  const firstGrip = film.instant({ of: "checkout/first", event: "gripClosed" });
  const secondGrip = film.instant({
    of: "checkout/second",
    event: "gripClosed",
  });
  const settled = film.instant({ of: "checkout/first", event: "settled" });
  const firstOpen = film.instant({ of: "checkout/first", event: "release" });
  const finalOpen = film.instant({ of: "checkout/second", event: "release" });
  const withdrawn = film.instant({ of: "checkout/second", event: "relax" });
  function visible(time: number) {
    return film.prop("carton", time);
  }
  const distance = AutoMovieEngineVector3.distance;
  for (const [performer, hand, handle, close, open] of [
    [first, "left", "right", firstGrip, firstOpen],
    [second, "right", "left", secondGrip, finalOpen],
  ] as const) {
    const segment = film
      .segments(performer.subject)
      .find((part) => part.id === `checkout/${performer.subject}`)!;
    TestValidator.predicate(
      `${performer.subject} keeps custody of its named rail until release`,
      segment.plan.contacts.some(
        (contact) =>
          contact.part === `${hand}Hand` &&
          contact.kind === "grip" &&
          contact.support.kind === "prop" &&
          contact.support.subject === "carton" &&
          contact.support.point === handle &&
          nclose(segment.start + contact.from * segment.plan.duration, close) &&
          nclose(segment.start + contact.to * segment.plan.duration, open),
      ),
    );
  }
  const pads = ["indexPad", "middlePad"] as const;
  const waiting = (firstGrip + secondGrip) / 2;
  TestValidator.predicate(
    "the first hand takes its rail while the carton still bears on the bench",
    pads.every(
      (pad) =>
        Math.abs(padAt(film, first, "left", firstGrip, -0.28, pad)) < 0.004,
    ) &&
      pads.every(
        (pad) => padAt(film, second, "right", waiting, 0.28, pad) > 0.004,
      ) &&
      nclose(visible(firstGrip).position.y, BENCH_HEIGHT),
  );
  TestValidator.predicate(
    "a late role takes its material grip before lift",
    secondGrip - firstGrip > 0.7 &&
      nclose(
        film.instant({ of: "checkout/first", event: "lift" }),
        secondGrip,
      ) &&
      distance(visible(firstGrip).position, visible(secondGrip).position) <
        1e-7,
  );
  for (const time of [secondGrip, (secondGrip + settled) / 2, settled]) {
    for (const [performer, hand, x] of [
      [first, "left", -0.28],
      [second, "right", 0.28],
    ] as const) {
      const bones = film.bones(performer.subject, time);
      for (const pad of pads)
        TestValidator.predicate(
          performer.subject + " keeps " + pad + " on its own rail",
          Math.abs(
            railGap(
              visible(time),
              x,
              HumanHand.frame(body, bones, hand, pad).point,
            ),
          ) < 0.004,
        );
      // The carriers stand still at the second grip and once the carton has
      // settled; between them they walk, a swing foot legitimately in the
      // air. The bearing points are read on the displayed foot colliders, so
      // a heel lifted onto the forefoot still bears.
      if (time === secondGrip || time === settled)
        for (const side of ["left", "right"] as const)
          TestValidator.predicate(
            performer.subject + " remains grounded",
            Math.abs(
              Math.min(
                ...HumanFoot.base(body, new Map(bones), [side]).map(
                  ({ y }) => y,
                ),
              ),
            ) < 0.004,
          );
    }
  }
  const target = visible(settled);
  const middle = visible((secondGrip + settled) / 2);
  TestValidator.predicate(
    "one elevated carton turns to its marked receiving frame",
    middle.position.y > BENCH_HEIGHT + 0.025 &&
      distance(target.position, rest.position) < 1e-7 &&
      Math.abs(
        AutoMovieEngineQuaternion.angle(
          target.rotation,
          carton.frame.rotation,
        ) -
          Math.PI / 120,
      ) < 1e-7,
  );
  const lip = film.site("bench", "top", settled).position;
  for (const x of [-0.215, 0.215])
    for (const z of [-0.18, 0.18]) {
      const corner = AutoMovieEngineVector3.add(
        target.position,
        AutoMovieEngineQuaternion.rotateVector(target.rotation, { x, y: 0, z }),
      );
      TestValidator.predicate(
        "each bottom corner lies within the workbench",
        Math.abs(corner.y - lip.y) < 1e-7 &&
          Math.abs(corner.x - lip.x) <= 0.6 &&
          Math.abs(corner.z - lip.z) <= 0.3175,
      );
    }
  const between = finalOpen - 0.08;
  TestValidator.predicate(
    "one actor leaves the carton still on the bench with the other hand holding",
    firstOpen > settled &&
      finalOpen - firstOpen > 0.39 &&
      Math.abs(padAt(film, first, "left", between, -0.28)) > 0.15 &&
      Math.abs(padAt(film, second, "right", between, 0.28)) < 0.004 &&
      distance(visible(between).position, rest.position) < 1e-7,
  );
  TestValidator.predicate(
    "the last hand leaves both pads clear and the carton keeps its settled frame",
    withdrawn > finalOpen &&
      pads.every(
        (pad) =>
          Math.abs(padAt(film, second, "right", finalOpen - 1e-6, 0.28, pad)) <
            0.004 && padAt(film, second, "right", withdrawn, 0.28, pad) > 0.004,
      ) &&
      distance(visible(withdrawn).position, rest.position) < 1e-7 &&
      AutoMovieEngineQuaternion.angle(
        visible(withdrawn).rotation,
        rest.rotation,
      ) < 1e-7,
  );
  const takeAgain = film.instant({ of: "takeAgain", event: "gripClosed" });
  const lifted = film.instant({ of: "takeAgain", event: "lifted" });
  TestValidator.predicate(
    "the following ordinary grip takes the actual settled carton",
    takeAgain > withdrawn &&
      distance(
        visible(takeAgain - 0.00005).position,
        visible(takeAgain + 0.00005).position,
      ) < 0.01 &&
      visible(lifted).position.y - BENCH_HEIGHT > 0.03,
  );
  const remounted = rehearse(
    [staged.episode],
    pickup.putDown(
      {
        prop: "carton",
        hand: "right",
        onto: { prop: "bench", point: "stack" },
      },
      "mountAgain",
    ),
  );
  const placed = remounted.instant({ of: "mountAgain", event: "placed" });
  const unheld = remounted.instant({ of: "mountAgain", event: "release" });
  const receiver = remounted.site("bench", "stack", placed);
  const mounted = remounted.prop("carton", unheld + 0.00005);
  TestValidator.predicate(
    "a later ordinary mount owns the returned carton",
    () =>
      placed > finalOpen &&
      distance(mounted.position, receiver.position) < 0.001 &&
      distance(mounted.position, rest.position) > 0.02 &&
      remounted
        .segments(second.subject)
        .at(-1)!
        .plan.mounts?.some(
          (mount) =>
            mount.prop === "carton" &&
            mount.onto === "bench" &&
            mount.point === "stack",
        ) === true,
  );

  const launched = rehearse(
    [staged.episode],
    pickup.throwObject(
      {
        prop: "carton",
        hand: "right",
        style: "underarm",
        target: {
          kind: "point",
          frame: "world",
          at: { x: 0.57, y: 0.75, z: 2 },
        },
      },
      "throwAgain",
    ),
  );
  const thrown = launched.instant({ of: "throwAgain", event: "release" });
  TestValidator.predicate(
    "a later ordinary launch owns the returned carton",
    thrown > finalOpen &&
      launched.flights("carton").length === 1 &&
      distance(
        launched.prop("carton", thrown).position,
        launched.prop("carton", thrown + 0.08).position,
      ) > 0.05,
  );

  // The carriers walk the carton around a shallow turn to a second bench.
  const far = AutoMovieMotionHumanObject.prop(
    "far",
    AutoMovieArchetypeTable.create({ kind: "workbench", height: BENCH_HEIGHT }),
    { at: { x: 0.3, y: 0, z: 1.27 }, yaw: 15, fixed: true },
  );
  const turnedRest: IAutoMovieRigidTransform = {
    position: { x: 0.3, y: BENCH_HEIGHT, z: 1.27 },
    rotation: AutoMovieEngineQuaternion.fromAxisAngle({ x: 0, y: 1, z: 0 }, 15),
  };
  const walked = AutoMovieMotionHumanSharedCarry.stage({
    ...input,
    id: "turning",
    end: { prop: far, point: "top" },
    trajectory: {
      duration: 0.5,
      rise: 0.05,
      to: turnedRest,
      via: [{ x: 0.08, y: 0, z: 0.8 }],
    },
  });
  const carried = new AutoMovieMotionHumanPerformance({
    seed: SEED,
    performers: [first, second],
    props: [carton, bench, far],
    laws: [walked.law],
    sharedCarry: [walked.episode],
    composition: walked.chains[0].with(walked.chains[1]).node,
  });
  const lifted0 = carried.instant({ of: "turning/first", event: "lift" });
  const landed = carried.instant({ of: "turning/first", event: "settled" });
  const midway = carried.prop("carton", (lifted0 + landed) / 2);
  TestValidator.predicate(
    "both carriers walk the raised carton along the turn to the far bench",
    midway.position.z - carton.frame.position.z > 0.25 &&
      midway.position.y > BENCH_HEIGHT + 0.02 &&
      distance(carried.prop("carton", landed).position, turnedRest.position) <
        1e-7 &&
      [first, second].every(
        (performer: IAutoMovieMotionHumanPerformer): boolean =>
          distance(
            carried.posture(performer.subject, landed).root,
            carried.posture(performer.subject, lifted0).root,
          ) > 0.5,
      ),
  );

  refuses(() =>
    AutoMovieMotionHumanSharedCarry.stage({
      ...input,
      carriers: [
        input.carriers[0],
        { ...input.carriers[1], performer: actor("second", 2.2) },
      ],
    }),
  );
  refuses(() =>
    AutoMovieMotionHumanSharedCarry.stage({
      ...input,
      carriers: [input.carriers[0], { ...input.carriers[1], handle: "right" }],
    }),
  );
  refuses(() =>
    AutoMovieMotionHumanSharedCarry.stage({
      ...input,
      trajectory: {
        ...input.trajectory,
        to: { ...rest, position: { ...rest.position, z: 1.0 } },
      },
    }),
  );
}

function railGap(
  frame: IAutoMovieRigidTransform,
  x: number,
  point: IAutoMovieVector3,
): number {
  const local = HumanPropFrame.relative(frame, {
    position: point,
    rotation: AutoMovieEngineQuaternion.identity(),
  }).position;
  return (
    Math.hypot(
      local.x - x,
      local.y - 0.165,
      Math.max(0, Math.abs(local.z) - 0.11),
    ) - 0.018
  );
}

function padAt(
  film: AutoMovieMotionHumanPerformance,
  performer: IAutoMovieMotionHumanPerformer,
  side: AutoMovieHumanSide,
  time: number,
  x: number,
  region: "indexPad" | "middlePad" = "indexPad",
): number {
  const pad = HumanHand.frame(
    performer.body,
    film.bones(performer.subject, time),
    side,
    region,
  ).point;
  return railGap(film.prop("carton", time), x, pad);
}

function refuses(run: () => unknown): void {
  let error: unknown;
  try {
    run();
  } catch (caught: unknown) {
    error = caught;
  }
  TestValidator.predicate(
    "inadmissible material or role is refused",
    error instanceof AutoMovieMotionHumanRefusal,
  );
}
