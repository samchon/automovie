import {
  type IAutoMovieInteractionEvent,
  type IAutoMovieMotionHumanBlast,
  type IAutoMovieMotionHumanForce,
  type IAutoMovieMotionHumanForceSustainedInput,
  type IAutoMovieMotionHumanImpulse,
  type IAutoMovieMotionHumanSustainedForce,
  type IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";
import { readHumanBlastImpulse } from "../../../../../packages/motions/src/internal/human-hit-resolution/readHumanBlastImpulse";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";
import { prepareWithin as humanForcePrepareWithin } from "../../../../../packages/motions/src/internal/force-exchange/human-force/prepareWithin";
import { prepareAt as humanForcePrepareAt } from "../../../../../packages/motions/src/internal/force-exchange/human-force/prepareAt";
import { prepare as humanForcePrepare } from "../../../../../packages/motions/src/internal/force-exchange/human-force/prepare";
import { ofHit as humanForceOfHit } from "../../../../../packages/motions/src/internal/force-exchange/human-force/ofHit";

/**
 * Timed forces attach to the specified actor and vanish outside their window. A
 * caught ball transfers only the momentum lost to its receiving target.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names subject and time filtering, sustained forces, synthetic impulse falloff, and transferred momentum or missing recipient.
 * @evidence contracts/development/testing.md#behavioral-verification Calls `HumanForce` and `HumanBlast.impulse` with typed timed forces and an interaction event for a caught ball. It checks overlap counts, force values and delivered impulse or absence.
 * @evidence contracts/development/testing.md#independent-expectations The 0.5–2.5 s interval includes Ann's impulse at 1 and the start of her push at 2, but 1.2–1.8 s includes neither. The constant 5 N push ends before 3.5 s. A 0.25 kg ball stopping from -2, 0, or 2 m/s gives X impulses -0.5, 0, or 0.5 N·s.
 */
export function test_motions_perform_force(): void {
  scenario_test_motions_perform_force();
  scenario_test_motions_perform_force_impulse();
  scenario_test_motions_perform_force_admission();
}

/**
 * `HumanForce.prepareWithin` binds the forces on a person for span reads.
 * `HumanForce.prepareAt` binds a sustained force for second reads.
 * `readHumanBlastImpulse` gives a blast's reference impulse within its reference
 * distance and its inverse square beyond.
 *
 * Scenarios:
 *
 * 1. Of an impulse at 1 s and a push from 2 to 3 s on Ann and a push on Bob, the
 *    span 0.5 to 2.5 s takes both of Ann's, 1.2 to 1.8 s none.
 * 2. A constant push reads its force inside its span and zero after; a varying one
 *    reads its function.
 * 3. A 40 N·s blast gives 40 within a metre and 10 at 2 m.
 */
function scenario_test_motions_perform_force(): void {
  const kick: IAutoMovieMotionHumanImpulse = {
    kind: "impulse",
    subject: "ann",
    at: { type: "bone", bone: "chest", point: { x: 0, y: 0, z: 0 } },
    time: 1,
    impulse: { x: 0, y: 0, z: -20 },
  };
  const push: IAutoMovieMotionHumanSustainedForce = {
    kind: "sustained",
    subject: "ann",
    at: kick.at,
    start: 2,
    end: 3,
    force: { type: "constant", value: { x: 5, y: 0, z: 0 } },
  };
  const other: IAutoMovieMotionHumanSustainedForce = {
    ...push,
    subject: "bob",
  };
  const all: readonly IAutoMovieMotionHumanForce[] = [kick, push, other];

  // 1. Within a span.
  const within = humanForcePrepareWithin(all, "ann");
  TestValidator.predicate(
    "a span's forces on one person",
    within(0.5, 2.5).length === 2 && within(1.2, 1.8).length === 0,
  );

  // 2. A sustained force's value.
  const varying: IAutoMovieMotionHumanSustainedForce = {
    ...push,
    force: {
      type: "rule",
      read: (seconds: number): IAutoMovieVector3 => ({
        x: seconds,
        y: 0,
        z: 0,
      }),
    },
  };
  const readPush = humanForcePrepareAt(push);
  const readVarying = humanForcePrepareAt(varying);
  TestValidator.predicate(
    "a sustained force inside and outside its span",
    vclose(readPush(2.5), { x: 5, y: 0, z: 0 }, 0) &&
      vclose(readPush(3.5), { x: 0, y: 0, z: 0 }, 0) &&
      vclose(readVarying(2.5), { x: 2.5, y: 0, z: 0 }, 0),
  );

  // 3. A blast's fall-off.
  const blast: IAutoMovieMotionHumanBlast.IBlast = {
    id: "bang",
    point: { x: 0, y: 0, z: 0 },
    time: 0,
    radius: 5,
    impulse: 40,
  };
  TestValidator.predicate(
    "within a metre the reference, beyond its inverse square",
    readHumanBlastImpulse(blast, 0.5) === 40 &&
      nclose(readHumanBlastImpulse(blast, 2), 10, 1e-12),
  );
}

/**
 * Admit saved force shapes once without changing their film clock or site.
 *
 * Scenarios:
 *
 * 1. A saved sternum push still applies five newtons in world X. A legacy rule at
 *    a bone-local point is called at film second 2, once and only inside its
 *    interval.
 */
function scenario_test_motions_perform_force_admission(): void {
  const savedInput: IAutoMovieMotionHumanForce.IInput = JSON.parse(
    '{"kind":"sustained","subject":"ann","at":"sternum","start":2,"end":3,"force":{"x":5,"y":0,"z":0}}',
  );
  const saved: IAutoMovieMotionHumanForce = humanForcePrepare(savedInput);
  TestValidator.predicate(
    "a saved sternum push keeps its site and force",
    saved.kind === "sustained" &&
      saved.at.type === "region" &&
      saved.at.region === "sternum" &&
      vclose(humanForcePrepareAt(saved)(2.5), { x: 5, y: 0, z: 0 }, 1e-12),
  );
  const times: number[] = [];
  const input: IAutoMovieMotionHumanForceSustainedInput = {
    kind: "sustained",
    subject: "ann",
    start: 2,
    end: 3,
    at: { bone: "chest", point: { x: 0.1, y: 0, z: 0 } },
    force: (seconds: number): IAutoMovieVector3 => {
      times.push(seconds);
      return { x: seconds * 2, y: 0, z: 0 };
    },
  };
  const legacyRule: IAutoMovieMotionHumanForce = humanForcePrepare(input);
  if (legacyRule.kind !== "sustained") throw new Error("Expected a sustained force");
  const read = humanForcePrepareAt(legacyRule);
  TestValidator.predicate(
    "a legacy rule uses film time once and keeps the bone-local point",
    legacyRule.at.type === "bone" &&
      nclose(legacyRule.at.point.x, 0.1, 1e-12) &&
      vclose(read(1), { x: 0, y: 0, z: 0 }, 1e-12) &&
      vclose(read(2), { x: 4, y: 0, z: 0 }, 1e-12) &&
      times.length === 1 &&
      times[0] === 2,
  );
}

/**
 * Catching a juggling ball transfers its lost momentum to the catcher.
 *
 * Scenarios:
 *
 * 1. Evaluate the operation at the interior and the limiting case.
 */
function scenario_test_motions_perform_force_impulse(): void {
  const receiver: IAutoMovieMotionHumanForce.IReceiver = {
    mass: 60,
    velocity: { x: 0, y: 0, z: 0 },
  };
  for (const speed of [-2, 0, 2]) {
    const caught: IAutoMovieInteractionEvent = {
      id: "catch",
      kind: "hit",
      source: "collisionSolver",
      time: 0.5,
      actor: "ball",
      target: "catcher",
      object: null,
      point: null,
      actionIndex: null,
      reaction: null,
      mass: 0.25,
      velocity: { x: speed, y: 0, z: 0 },
      exit: { x: 0, y: 0, z: 0 },
    };
    const delivered = humanForceOfHit(caught, receiver);
    TestValidator.predicate(
      "ball momentum is transferred",
      delivered !== null &&
        nclose(delivered.impulse.x, 0.25 * speed) &&
        delivered.time === 0.5,
    );
    TestValidator.equals(
      "no receiving contact",
      humanForceOfHit({ ...caught, target: null }, receiver),
      null,
    );
  }
}
