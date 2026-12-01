import {
  AutoMovieArchetypeBasketballHoop,
  AutoMovieArchetypeSphericalBall,
} from "@automovie/archetypes";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanBallPlay,
  IAutoMovieMotionHumanBallPlayDisc,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSegment,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanJump,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanThrowCatch,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { assertTakeClean } from "../../internal/assertTakeClean";
import { ballPossessions } from "../../internal/ballPossessions";
import { motionHumanBody } from "../../internal/motionHumanBody";
import { HumanBallPlay } from "../../../../../packages/motions/src/sport/internal/HumanBallPlay";

/**
 * Seconds from the chest pass's release to the catch: the court pass
 * fixture's 0.4 s staging value.
 */
const FLIGHT: number = 0.4;

/**
 * Seconds the defender leaves the floor after the dunker: a step behind, as
 * the slam-dunk benchmark's screenplay stages the late contest.
 */
const LATE: number = 0.12;

/**
 * A competitive possession's finish through the public chain: a chest pass to
 * a wing planted in front of the ring, a two-hand catch, a jump-stop two-hand
 * dunk with a late vertical contest beside it, the landing and a stand.
 *
 * The stock hoop stands at the origin with its ring toward +Z. The wing, the
 * ANSUR tall man (`m-tall`, an elite performer), plants 0.9 m in front of the
 * ring's centre facing it; an m-average passer 3 m out passes to the wing's
 * chest. A second tall man stands 0.7 m to the wing's left and contests.
 *
 * Scenarios:
 *
 * 1. The ball's play is the passer's hold and launch, the wing's catch of that
 *    launch, and the wing's dunk launch.
 * 2. The dunk's events come in order: `takeoff`, `release`, `grab`, `letGo`,
 *    `land`.
 * 3. The whole ball passes down through the ring's opening (the clear radius
 *    less the ball's) between the dunk's release and its grab.
 * 4. The contest leaves the floor `LATE` seconds after the dunk's take-off.
 * 5. The three performers pass the motion audit at 24 Hz: the hands meet the
 *    ball and the ring without cutting into them, the feet stay planted, and
 *    nothing jumps across the catch, the dunk's phases or the landing.
 */
export function test_motions_sport_court_possession_dunk(): void {
  const hoopModel = AutoMovieArchetypeBasketballHoop.create({ id: "hoop" });
  const hoop: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "hoop",
    hoopModel,
    { at: { x: 0, y: 0, z: 0 }, yaw: 0, fixed: true },
  );
  const opening: IAutoMovieAffordance = hoopModel.affordances.find(
    (site: IAutoMovieAffordance): boolean => site.id === "rimOpening",
  )!;
  const ring: IAutoMovieVector3 = opening.frame.translation;
  const ballModel = AutoMovieArchetypeSphericalBall.create({
    id: "ball",
    kind: "basketball",
  });
  const radius: number = ballModel.dimensions.diameter! / 2;

  const wingAt: IAutoMovieVector3 = { x: 0, y: 0, z: ring.z + 0.9 };
  const passerAt: IAutoMovieVector3 = { x: -1.6, y: 0, z: ring.z + 3.4 };
  const defenderAt: IAutoMovieVector3 = { x: 0.7, y: 0, z: ring.z + 1.1 };
  const wing = motionHumanBody("m-tall");
  const passerBody = motionHumanBody("m-average");
  const defenderBody = motionHumanBody("m-tall");
  const stature: number = wing.measure.stature;
  // The pass meets the wing's hands before its chest, toward the passer:
  // the court pass fixture's 0.43 m ahead at 0.76 of a 1.756 m receiver's
  // stature, scaled.
  const toward: number = Math.atan2(
    passerAt.x - wingAt.x,
    passerAt.z - wingAt.z,
  );
  const reach: number = 0.43 * (stature / 1.756);
  const catchAt: IAutoMovieVector3 = {
    x: wingAt.x + Math.sin(toward) * reach,
    y: 0.76 * stature,
    z: wingAt.z + Math.cos(toward) * reach,
  };
  const s: number = passerBody.measure.stature / 1.756;
  const passerYaw: number =
    (Math.atan2(wingAt.x - passerAt.x, wingAt.z - passerAt.z) * 180) / Math.PI;
  const ball: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "ball",
    ballModel,
    {
      at: ahead(passerAt, passerYaw, 0.26 * s, 0.42 * s, 0.96 * s - radius),
      yaw: 0,
    },
  );

  const dunk = AutoMovieMotionHumanThrowCatch.dunk;
  const verticalContest = AutoMovieMotionHumanJump.verticalContest;
  const Chain = AutoMovieMotionHumanChain.extend({ dunk, verticalContest });
  const passer = Chain.subject("passer")
    .pickUp({ prop: "ball", handle: "grip", lift: 0 }, "pickup")
    .stand({ hold: 0.25 }, "gather")
    .ballSport(
      { kind: "chestPass", prop: "ball", at: catchAt, flightSeconds: FLIGHT },
      "pass",
    )
    .stand({ hold: 2 });
  const finisher = Chain.subject("wing")
    .stand()
    .stageCatch(
      { partner: "pass", ball: "ball", hands: "two", intercept: FLIGHT },
      "catch",
    )
    .sync({ of: "pass", event: "stroke" })
    .dunk(
      { ball: "ball", hoop: "hoop", hands: 2, gather: "jump-stop" },
      "dunk",
    )
    .stand({ hold: 0.5 });
  const contest = Chain.subject("defender")
    .stand()
    .verticalContest({ apex: 0.4 }, "contest")
    .sync({ of: "dunk", event: "takeoff", offset: LATE, align: "takeoff" })
    .stand({ hold: 0.5 });
  const take: AutoMovieMotionHumanPerformance =
    new AutoMovieMotionHumanPerformance({
      seed: "possession-dunk",
      laws: [dunk, verticalContest],
      performers: [
        {
          subject: "passer",
          body: passerBody,
          at: passerAt,
          yaw: passerYaw,
          proficiency: { type: "level", level: "elite" },
        },
        {
          subject: "wing",
          body: wing,
          at: wingAt,
          yaw: (toward * 180) / Math.PI,
          proficiency: { type: "level", level: "elite" },
        },
        {
          subject: "defender",
          body: defenderBody,
          at: defenderAt,
          yaw: 180,
          proficiency: { type: "level", level: "elite" },
        },
      ],
      props: [ball, hoop],
      composition: passer.with(finisher, contest).node,
    });

  // 1.
  TestValidator.equals(
    "the possession's custody",
    ballPossessions(take.play("ball")),
    [
      "hold:passer:false",
      "launch:passer",
      "hold:wing:true",
      "launch:wing",
    ],
  );

  // 2.
  const finish: IAutoMovieMotionHumanSegment = take
    .segments("wing")
    .find((segment) => segment.id === "dunk")!;
  const at = (
    segment: IAutoMovieMotionHumanSegment,
    name: string,
  ): number =>
    segment.start +
    segment.plan.duration *
      segment.plan.events.find((event) => event.name === name)!.share;
  const order: number[] = ["takeoff", "release", "grab", "letGo", "land"].map(
    (name: string): number => at(finish, name),
  );
  TestValidator.predicate(
    `the dunk's events in order (${order.map((s) => s.toFixed(3)).join(", ")})`,
    order.every((s: number, i: number) => i === 0 || s > order[i - 1]!),
  );

  // 3.
  const gate: IAutoMovieMotionHumanBallPlayDisc =
    HumanBallPlay.opening(opening, hoop.frame, radius);
  const scored: IAutoMovieMotionHumanBallPlay.ICrossing | undefined =
    HumanBallPlay.crossing(
      take,
      "ball",
      gate,
      at(finish, "release"),
      at(finish, "grab"),
      ball.shapes![0]!.transform.position,
    );
  TestValidator.predicate(
    `the whole ball passes down through the ring (${scored?.seconds.toFixed(3)} s)`,
    scored !== undefined,
  );

  // 4.
  const leap: IAutoMovieMotionHumanSegment = take
    .segments("defender")
    .find((segment) => segment.id === "contest")!;
  TestValidator.predicate(
    "the contest leaves the floor a step after the dunker",
    Math.abs(at(leap, "takeoff") - (at(finish, "takeoff") + LATE)) < 1e-9,
  );

  // 5.
  assertTakeClean("the possession's finish", take);
}

/*
 * A point beside and ahead of a performer facing `yaw` degrees: `right`
 * metres to its right, `forward` metres ahead, `up` metres above the floor.
 */
function ahead(
  at: IAutoMovieVector3,
  yaw: number,
  right: number,
  forward: number,
  up: number,
): IAutoMovieVector3 {
  const r: number = (yaw * Math.PI) / 180;
  return {
    x: at.x - Math.cos(r) * right + Math.sin(r) * forward,
    y: up,
    z: at.z + Math.sin(r) * right + Math.cos(r) * forward,
  };
}
