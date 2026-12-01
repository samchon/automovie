import {
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionCoupling,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBearing,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanRefusal,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanAuthoring } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanBearing } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanBearing";
import { AutoMovieMotionHumanPhases } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPhases";
import { humanCarriedCouplingPoseStood } from "../../../../../packages/motions/src/compose/internal/humanCarriedCouplingPoseStood";
import { AutoMovieMotionHumanRefusal } from "../../../../../packages/motions/src/law/AutoMovieMotionHumanRefusal";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { resolveHumanPosture } from "../../../../../packages/motions/src/posture/internal/resolveHumanPosture";
import { motionCoupleContext } from "../../internal/motionCoupleContext";
import { motionHumanBody } from "../../internal/motionHumanBody";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";
import { standPosture } from "../../../../../packages/motions/src/compose/locomotion/stand";
import { humanFrameHeading } from "../../../../../packages/motions/src/posture/internal/humanFrameHeading";
import { humanFrameTurn } from "../../../../../packages/motions/src/posture/internal/humanFrameTurn";

/**
 * A piggyback: the borne sternum on the bearer's upper back, the borne arms
 * about the bearer's shoulders, the bearer's hands under the borne thighs,
 * waiting at the bearer's hips when nothing is borne.
 */
const PIGGYBACK: IAutoMovieMotionHumanBearing.ICoupleKey = {
  rests: "sternum",
  on: "upperBack",
  turn: 0,
  pitch: 20,
  legs: [70, 80, 25],
  straddles: true,
  clings: ["shoulderLeft", "shoulderRight"],
  holds: [
    {
      grips: { type: "borne", region: "thighOuterLeft" },
      place: {
        region: "hipLeft",
        offset: { out: 0.15, up: 0, forward: -0.1 },
      },
    },
    {
      grips: { type: "borne", region: "thighOuterRight" },
      place: {
        region: "hipRight",
        offset: { out: 0.15, up: 0, forward: -0.1 },
      },
    },
  ],
};

/**
 * A walk supported between two helpers (the two-person support carry): the
 * first helper on the borne body's left, its left shoulder under the borne left
 * arm, its right hand reaching behind the back; here that hand clasps the
 * second helper's left wrist instead of the far hip.
 */
const SUPPORTED: IAutoMovieMotionHumanBearing.ICoupleKey = {
  rests: "ribsLeft",
  on: "ribsRight",
  turn: 0,
  pitch: 0,
  legs: [0, 5, 0],
  clings: ["shoulderLeft", null],
  holds: [
    null,
    {
      grips: { type: "bearer", role: "second", region: "wristLeft" },
      place: {
        region: "hipRight",
        offset: { out: 0.45, up: 0.1, forward: 0 },
      },
    },
  ],
};

/** The second helper on the borne body's right, its left hand on the far hip. */
const SUPPORTED_LEFT: IAutoMovieMotionHumanBearing.ICoupleKey = {
  rests: "ribsRight",
  on: "ribsLeft",
  turn: 0,
  pitch: 0,
  legs: [0, 5, 0],
  clings: [null, "shoulderRight"],
  holds: [
    {
      grips: { type: "borne", region: "hipLeft" },
      place: {
        region: "hipLeft",
        offset: { out: 0.45, up: 0.1, forward: 0 },
      },
    },
    null,
  ],
  nearer: [["lowerBack", null]],
};

/** The cast's performers: `a` bears, `b` is borne, `c` is the second helper. */
type Subject = "a" | "b" | "c";

/** The pair's cast. */
const PARTNERS: IAutoMovieMotionHumanBearing.ICouplePartners = {
  bearer: "a",
  borne: "b",
};

/** The trio's cast. */
const TRIO: IAutoMovieMotionHumanBearing.ICouplePartners = {
  ...PARTNERS,
  second: "c",
};

/** Where a riding region must lie on its region, metres. */
const RIDE: number = 1e-3;

/** Where each performer stands, world metres along +Z. */
const STANDS: Readonly<Record<Subject, IAutoMovieVector3>> = {
  a: { x: 0, y: 0, z: 0 },
  b: { x: 0, y: 0, z: -0.4 },
  c: { x: -0.8, y: 0, z: 0 },
};

/**
 * A context of one performer of the cast, the meeting solving as the
 * performance would.
 */
function context(
  subject: Subject,
  bodies: Readonly<Record<Subject, IAutoMovieMotionHumanBody>>,
  solves: IAutoMovieMotionCoupling[],
): IAutoMovieMotionHumanActionContext {
  return motionCoupleContext(
    subject,
    {
      a: { body: bodies.a, at: STANDS.a },
      b: { body: bodies.b, at: STANDS.b },
      c: { body: bodies.c, at: STANDS.c },
    },
    { bearer: "a", borne: "b", second: "c" },
    solves,
  );
}
/** The act's phases: a 0.4 s reach, a 2 s hold and a 0.4 s release. */
function phases(
  c: IAutoMovieMotionHumanActionContext,
): IAutoMovieMotionHumanPhases<string> {
  return AutoMovieMotionHumanPhases.sequence(c, {
    phases: [
      { name: "reach", length: 0.4 },
      { name: "hold", length: 2, still: true },
      { name: "release", length: 0.4 },
    ],
  });
}

/** The refusal a call throws, or null. */
function refusal(run: () => unknown): IAutoMovieMotionHumanRefusal | null {
  try {
    run();
  } catch (error) {
    if (error instanceof AutoMovieMotionHumanRefusal) return error;
    throw error;
  }
  return null;
}

/** A region's surface point on a body in a posture, world metres. */
function region(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  name: AutoMovieHumanoidRegion,
): IAutoMovieVector3 {
  const frame: IAutoMovieMotionHumanBody["surfaces"]["regions"][AutoMovieHumanoidRegion] =
    body.surfaces.regions[name];
  return AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfacePointNormal(
    frame,
    poseBones(body, resolveHumanPosture(body, posture).pose).get(frame.bone)!,
  ).point;
}

/** How far apart two locking palms may lie, metres: a hand's thickness. */
const MEET: number = 0.05;

/**
 * The distance between the two helpers' locking palms at the middle of the
 * hold, each clasping the other's wrist under `at` (or, with `at` absent, at
 * the other's wrist as it stands): the first helper (`a`) at the origin facing
 * +Z, the second (`c`) where the coupling puts its anchor bone, as an author
 * staging the pair would place it.
 */
function claspGap(
  bodies: Readonly<Record<Subject, IAutoMovieMotionHumanBody>>,
  at: AutoMovieHumanoidRegion | undefined,
): number {
  const clasped = (
    role: "bearer" | "second",
    region: AutoMovieHumanoidRegion,
    held: IAutoMovieMotionHumanBearing.ICoupleHold,
  ): IAutoMovieMotionHumanBearing.ICoupleHold => ({
    ...held,
    grips: {
      type: "bearer",
      role,
      region,
      ...(at === undefined ? {} : { at }),
    },
  });
  const key: IAutoMovieMotionHumanBearing.ICoupleKey = {
    ...SUPPORTED,
    holds: [null, clasped("second", "wristLeft", SUPPORTED.holds[1]!)],
  };
  const secondKey: IAutoMovieMotionHumanBearing.ICoupleKey = {
    rests: SUPPORTED_LEFT.rests,
    on: SUPPORTED_LEFT.on,
    turn: SUPPORTED_LEFT.turn,
    pitch: SUPPORTED_LEFT.pitch,
    legs: SUPPORTED_LEFT.legs,
    clings: SUPPORTED_LEFT.clings,
    holds: [clasped("bearer", "wristRight", SUPPORTED_LEFT.holds[0]!), null],
  };
  const roles = { bearer: "a", borne: "b", second: "c" };
  const solves: IAutoMovieMotionCoupling[] = [];
  const plan = (
    cast: Readonly<Record<string, motionCoupleContext.IMember>>,
    who: "a" | "c",
  ): IAutoMovieMotionHumanActionPlan => {
    const c: IAutoMovieMotionHumanActionContext = motionCoupleContext(
      who,
      cast,
      roles,
      solves,
    );
    const p: IAutoMovieMotionHumanPhases<string> = phases(c);
    return AutoMovieMotionHumanAuthoring.act(c, {
      phases: p,
      base: AutoMovieMotionHumanBase.entered(c, { phases: p }),
      parts: [
        AutoMovieMotionHumanBearing.couple(c, {
          role: who === "a" ? "bearer" : "second",
          partners: TRIO,
          key,
          secondKey,
          phases: p,
          from: "hold",
          to: "release",
          reach: "start",
          back: "end",
        }),
      ],
    });
  };
  const cast: Record<string, motionCoupleContext.IMember> = {
    a: { body: bodies.a, at: STANDS.a },
    b: { body: bodies.b, at: STANDS.b },
    c: { body: bodies.c, at: STANDS.c },
  };
  plan(cast, "a");
  const coupling: IAutoMovieMotionCoupling = solves[0]!;
  const frame = coupling.bearers!["second"]!;
  const still = { incline: 0, depth: 0 };
  const first: IAutoMovieResolvedBone = humanCarriedCouplingPoseStood(
    bodies.a,
    still,
  ).get(coupling.anchor)!;
  const own: IAutoMovieResolvedBone = humanCarriedCouplingPoseStood(
    bodies.c,
    still,
  ).get(frame.anchor)!;
  const yaw: number = humanFrameHeading(
    AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineQuaternion.multiply(first.worldRotation, frame.rotation),
      AutoMovieEngineQuaternion.inverse(own.worldRotation),
    ),
  );
  const placed: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    AutoMovieEngineVector3.add(
      first.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(
        first.worldRotation,
        frame.position,
      ),
    ),
    AutoMovieEngineQuaternion.rotateVector(
      humanFrameTurn(yaw),
      own.worldPosition,
    ),
  );
  const staged: Record<string, motionCoupleContext.IMember> = {
    ...cast,
    c: { body: bodies.c, at: { x: placed.x, y: 0, z: placed.z }, yaw },
  };
  const middle: number = 1.4;
  return AutoMovieEngineVector3.distance(
    region(bodies.a, plan(staged, "a").posture(middle), "palmRight"),
    region(bodies.c, plan(staged, "c").posture(middle), "palmLeft"),
  );
}

/**
 * `AutoMovieMotionHumanBearing.couple` gives each role of a body borne on
 * another its part from one solve: the borne body rides its bearer, the load
 * shares balance the borne weight, every role reads one coupling, the bearer's
 * hands and stance follow the window, and each documented fault is refused on
 * its axis.
 *
 * An average man (`a`) carries the smallest woman (`b`) piggyback; the act's
 * phases are a 0.4 s reach, a 2 s hold and a 0.4 s release.
 *
 * Scenarios:
 *
 * 1. The borne contacts' load shares are each within [0, 1] and sum to 1, the
 *    statics of a body at rest on point supports.
 * 2. The borne part writes the whole body over the hold, and at its middle the
 *    borne sternum lies on the bearer's upper back within 1 mm.
 * 3. The lift leaves the entry posture at the start and lands on the ride at the
 *    hold, rising above where the body will ride on the way, and reports the
 *    `lift.height` default it used.
 * 4. The set-down leaves the ride at the release and stands the body in its entry
 *    posture on the floor straight below where it rode. Lowered with `down: {
 *    type: "lie" }`, it lies on its back on the floor straight below, its root
 *    a half chest depth up and its chest above its back; on its left side, a
 *    half shoulder width up, its left shoulder down.
 * 5. The bearer's law and the borne law solve the same coupling.
 * 6. The bearer's part holds both thighs from the reach to the release, with one
 *    grip window per palm over the hold, and its stance modifier rises over the
 *    reach and falls over the release.
 * 7. With a second helper (c, an average woman) on the borne body's right, the
 *    first helper's right hand clasps the second's left wrist behind the borne
 *    back: its part grips the second helper's wrist over the hold, the second
 *    helper's part grips the borne far hip, both read the same coupling, and
 *    neither takes a stance of its own.
 * 8. Staged where the coupling puts it, the second helper's left palm and the
 *    first helper's right palm, clasping each other's wrists under the borne
 *    lower back, lie within 5 cm of each other at the middle of the hold; with
 *    no meeting region they do not, each reaching for the other's wrist where
 *    it hangs (MD0001 §2-21: "grasp each other's wrists securely").
 * 9. A role this law does not perform, a second helper without its key, a window
 *    out of order, a negative extra load, an absent partner, a clasp with no
 *    second helper, a clasp on the hand's own bearer and a hand gripping its
 *    own wrist are each refused on their axis.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines one solve per cast, the riding borne body, the load-share statics, the bearer's window and the refusal axes.
 * @evidence contracts/development/testing.md#behavioral-verification Plans both roles of a piggyback on real bodies through the owner and submits each faulty input.
 * @evidence contracts/development/testing.md#independent-expectations Load shares of a body at rest on point supports sum to 1 with none a pull; the resting region is read on the written posture through the engine's surface resolution.
 */
export function test_motions_authoring_bearing_couple(): void {
  const bodies: Readonly<Record<Subject, IAutoMovieMotionHumanBody>> = {
    a: motionHumanBody("m-average"),
    b: motionHumanBody("f-small"),
    c: motionHumanBody("f-average"),
  };
  const solves: IAutoMovieMotionCoupling[] = [];
  const a: IAutoMovieMotionHumanActionContext = context("a", bodies, solves);
  const b: IAutoMovieMotionHumanActionContext = context("b", bodies, solves);
  const phased: IAutoMovieMotionHumanPhases<string> = phases(a);
  const props = (
    role: IAutoMovieMotionHumanBearing.CoupleRole,
    on: IAutoMovieMotionHumanActionContext,
  ): IAutoMovieMotionHumanBearing.ICouple<string> => ({
    role,
    partners: PARTNERS,
    key: PIGGYBACK,
    phases: on === a ? phased : phases(on),
    from: "hold",
    to: "release",
    reach: "start",
    back: "end",
  });

  // 1. Load shares.
  // The borne body is lifted from the start and rides to the release.
  const borne: IAutoMovieMotionHumanAuthoring.IPart =
    AutoMovieMotionHumanBearing.couple(b, {
      role: "borne",
      partners: PARTNERS,
      key: PIGGYBACK,
      phases: phases(b),
      from: "hold",
      to: "release",
      reach: "start",
      back: "end",
    });
  const coupling: IAutoMovieMotionCoupling = solves[0]!;
  const bearing: readonly IAutoMovieMotionCoupling.IContact[] =
    coupling.contacts.filter(
      (c: IAutoMovieMotionCoupling.IContact): boolean => c.kind === "bear",
    );
  TestValidator.predicate(
    "the load shares balance the borne weight",
    coupling.contacts.every(
      (c: IAutoMovieMotionCoupling.IContact): boolean =>
        c.load >= 0 && c.load <= 1,
    ) &&
      nclose(
        coupling.contacts.reduce(
          (sum: number, c: IAutoMovieMotionCoupling.IContact): number =>
            sum + c.load,
          0,
        ),
        1,
        1e-9,
      ) &&
      bearing.length > 0,
  );

  // 2. The borne body rides its bearer.
  const ride = borne.primitives[1]!;
  const bp: IAutoMovieMotionHumanPhases<string> = phases(b);
  const middle: number = (bp.at("hold") + bp.at("release")) / 2;
  const written: IAutoMovieMotionHumanPosture = ride.write(
    standPosture(bodies.b, { x: 0, y: 0, z: -0.4 }, 0),
    middle,
  );
  const sternum: IAutoMovieVector3 = region(bodies.b, written, "sternum");
  const back: IAutoMovieVector3 = region(
    bodies.a,
    standPosture(bodies.a, { x: 0, y: 0, z: 0 }, 0),
    "upperBack",
  );
  TestValidator.predicate(
    "the borne part writes the whole body over the hold",
    ride.channels.length === 9 &&
      nclose(ride.from, bp.at("hold"), 1e-12) &&
      nclose(ride.to, bp.at("release"), 1e-12),
  );
  TestValidator.predicate(
    "the borne sternum lies on the bearer's upper back",
    Math.hypot(sternum.x - back.x, sternum.y - back.y, sternum.z - back.z) <=
      RIDE,
  );

  // 3. The lift settles onto the ride, over the bearer.
  const lift = borne.primitives[0]!;
  const entry: IAutoMovieMotionHumanPosture = b.entry.posture;
  const landed: IAutoMovieMotionHumanPosture = ride.write(entry, bp.at("hold"));
  const lifted: IAutoMovieMotionHumanPosture = lift.write(entry, bp.at("hold"));
  const halfway: IAutoMovieMotionHumanPosture = lift.write(
    entry,
    bp.at("hold") / 2,
  );
  TestValidator.predicate(
    "the lift leaves the entry and lands on the ride",
    nclose(lift.from, bp.at("start"), 1e-12) &&
      nclose(lift.to, bp.at("hold"), 1e-12) &&
      vclose(lift.write(entry, bp.at("start")).root, entry.root, 1e-9) &&
      vclose(
        region(bodies.b, lifted, "sternum"),
        region(bodies.b, landed, "sternum"),
        1e-6,
      ),
  );
  TestValidator.predicate(
    "the lift rises above where the body will ride",
    halfway.root.y > landed.root.y &&
      borne.defaults.some(
        (use): boolean =>
          use.key === "lift.height" &&
          typeof use.value === "number" &&
          use.value > 0,
      ),
  );

  // 4. The set-down leaves the ride and stands below where it rode.
  const down = borne.primitives[2]!;
  const left: IAutoMovieMotionHumanPosture = ride.write(
    entry,
    bp.at("release"),
  );
  const stood: IAutoMovieMotionHumanPosture = down.write(entry, bp.at("end"));
  TestValidator.predicate(
    "the set-down leaves the ride at the release",
    nclose(down.from, bp.at("release"), 1e-12) &&
      nclose(down.to, bp.at("end"), 1e-12) &&
      vclose(
        region(bodies.b, down.write(entry, bp.at("release")), "sternum"),
        region(bodies.b, left, "sternum"),
        1e-6,
      ),
  );
  TestValidator.predicate(
    "the set-down stands the body on the floor straight below where it rode",
    nclose(stood.root.x, left.root.x, 1e-6) &&
      nclose(stood.root.z, left.root.z, 1e-6) &&
      nclose(stood.root.y, entry.root.y, 1e-6) &&
      JSON.stringify(stood.joints) === JSON.stringify(entry.joints),
  );

  // 4b. A lowering lays the body on the floor.
  const lowered = (side: "supine" | "left"): IAutoMovieMotionHumanPosture =>
    AutoMovieMotionHumanBearing.couple(b, {
      role: "borne",
      partners: PARTNERS,
      key: PIGGYBACK,
      phases: bp,
      from: "hold",
      to: "release",
      back: "end",
      down: { type: "lie", side },
    }).primitives[1]!.write(entry, bp.at("end"));
  const supine: IAutoMovieMotionHumanPosture = lowered("supine");
  const onLeft: IAutoMovieMotionHumanPosture = lowered("left");
  TestValidator.predicate(
    "a lowering lays the body on its back on the floor below where it rode",
    nclose(
      supine.root.y,
      entry.root.y + bodies.b.measure.chestDepth / 2,
      1e-6,
    ) &&
      nclose(supine.root.x, left.root.x, 1e-6) &&
      nclose(supine.root.z, left.root.z, 1e-6) &&
      region(bodies.b, supine, "sternum").y >
        region(bodies.b, supine, "upperBack").y,
  );
  TestValidator.predicate(
    "a lowering onto the left side puts the left shoulder down",
    nclose(
      onLeft.root.y,
      entry.root.y + bodies.b.measure.shoulderHalfWidth,
      1e-6,
    ) &&
      region(bodies.b, onLeft, "shoulderLeft").y <
        region(bodies.b, onLeft, "shoulderRight").y,
  );

  // 5. One coupling for every role.
  const solved: number = solves.length;
  const carrying: IAutoMovieMotionHumanAuthoring.IPart =
    AutoMovieMotionHumanBearing.couple(a, props("bearer", a));
  TestValidator.predicate(
    "the bearer's law solves the borne law's coupling",
    solves.length === solved + 1 &&
      JSON.stringify(solves[solved]) === JSON.stringify(solves[0]),
  );

  // 6. The bearer's hands and stance follow the window.
  const arms = carrying.primitives.filter(
    (p: IAutoMovieMotionHumanAuthoring.IPart["primitives"][number]): boolean =>
      p.channels.includes("leftArm") || p.channels.includes("rightArm"),
  );
  const grips: number = arms
    .flatMap((p) => p.contacts ?? [])
    .filter((w) => w.kind === "grip").length;
  const stance = carrying.modifiers[0];
  TestValidator.predicate(
    "both hands hold from the reach to the release",
    arms.length === 2 &&
      arms.every(
        (p): boolean =>
          nclose(p.from, phased.at("start"), 1e-12) &&
          nclose(p.to, phased.at("end"), 1e-12),
      ) &&
      grips === 2,
  );
  TestValidator.predicate(
    "the stance rises over the reach and falls over the release",
    stance !== undefined &&
      stance.stage === "balance" &&
      nclose(
        stance.influence.rise,
        phased.at("hold") - phased.at("start"),
        1e-12,
      ) &&
      nclose(
        stance.influence.fall,
        phased.at("end") - phased.at("release"),
        1e-12,
      ),
  );

  // 7. A clasp between two helpers.
  const trio = (
    role: IAutoMovieMotionHumanBearing.CoupleRole,
    on: IAutoMovieMotionHumanActionContext,
  ): IAutoMovieMotionHumanBearing.ICouple<string> => ({
    ...props(role, on),
    partners: TRIO,
    key: SUPPORTED,
    secondKey: SUPPORTED_LEFT,
  });
  const c: IAutoMovieMotionHumanActionContext = context("c", bodies, solves);
  const before: number = solves.length;
  const first: IAutoMovieMotionHumanAuthoring.IPart =
    AutoMovieMotionHumanBearing.couple(a, trio("bearer", a));
  const second: IAutoMovieMotionHumanAuthoring.IPart =
    AutoMovieMotionHumanBearing.couple(c, trio("second", c));
  const windows = (
    part: IAutoMovieMotionHumanAuthoring.IPart,
  ): IAutoMovieMotionHumanAuthoring.IPart["primitives"][number]["contacts"] =>
    part.primitives.flatMap((p) => p.contacts ?? []);
  const clasp = windows(first)!.find(
    (w) =>
      w.kind === "grip" &&
      w.support.kind === "person" &&
      w.support.subject === "c" &&
      w.support.region === "wristLeft",
  );
  const hip = windows(second)!.find(
    (w) =>
      w.kind === "grip" &&
      w.support.kind === "person" &&
      w.support.subject === "b" &&
      w.support.region === "hipLeft",
  );
  TestValidator.predicate(
    "the first helper clasps the second's wrist over the hold",
    clasp !== undefined &&
      clasp.part === "rightHand" &&
      nclose(clasp.from, phased.at("hold") / phased.duration, 1e-12) &&
      nclose(clasp.to, phased.at("release") / phased.duration, 1e-12),
  );
  TestValidator.predicate(
    "the second helper grips the borne far hip",
    hip !== undefined && hip.part === "leftHand",
  );
  TestValidator.predicate(
    "both helpers read one coupling and keep their own stances",
    solves.length === before + 2 &&
      JSON.stringify(solves[before]) === JSON.stringify(solves[before + 1]) &&
      solves[before]!.bearers?.["second"] !== undefined &&
      first.modifiers.length === 0 &&
      second.modifiers.length === 0,
  );

  // 8. Two clasping hands meet under the borne region the clasp names, and
  // not where each would reach the other's wrist as it stands.
  const met: number = claspGap(bodies, "lowerBack");
  const apart: number = claspGap(bodies, undefined);
  TestValidator.predicate(
    "two clasping hands meet under the lower back",
    met <= MEET && apart > MEET,
  );

  // 9. Refusals.
  const absent: IAutoMovieMotionHumanActionContext = {
    ...a,
    performer: (subject: string) => {
      throw new AutoMovieMotionHumanRefusal({
        kind: "participant",
        axis: "subject",
        value: subject,
        reason: `no performer "${subject}" is in the scene`,
        fix: "place the performer",
      });
    },
  };
  for (const [title, kind, axis, run] of [
    [
      "a role this law does not perform",
      "parameter",
      "partners.borne",
      () => AutoMovieMotionHumanBearing.couple(a, props("borne", a)),
    ],
    [
      "a second helper without its key",
      "parameter",
      "secondKey",
      () =>
        AutoMovieMotionHumanBearing.couple(a, {
          ...props("bearer", a),
          partners: { ...PARTNERS, second: "c" },
        }),
    ],
    [
      "a window out of order",
      "parameter",
      "to",
      () =>
        AutoMovieMotionHumanBearing.couple(a, {
          ...props("bearer", a),
          from: "release",
          to: "hold",
          reach: "start",
          back: "end",
        }),
    ],
    [
      "a negative extra load",
      "parameter",
      "extra",
      () =>
        AutoMovieMotionHumanBearing.couple(a, {
          ...props("bearer", a),
          extra: -1,
        }),
    ],
    [
      "an absent partner",
      "participant",
      "partners.borne",
      () => AutoMovieMotionHumanBearing.couple(absent, props("bearer", a)),
    ],
    [
      "a clasp with no second helper",
      "parameter",
      "key.holds[1].grips",
      () =>
        AutoMovieMotionHumanBearing.couple(a, {
          ...props("bearer", a),
          key: SUPPORTED,
        }),
    ],
    [
      "a clasp on the hand's own bearer",
      "parameter",
      "key.holds[1].grips",
      () =>
        AutoMovieMotionHumanBearing.couple(a, {
          ...trio("bearer", a),
          key: {
            ...SUPPORTED,
            holds: [
              null,
              {
                ...SUPPORTED.holds[1]!,
                grips: { type: "bearer", role: "bearer", region: "wristLeft" },
              },
            ],
          },
        }),
    ],
    [
      "a hand gripping its own wrist",
      "parameter",
      "key.holds[1].grips.region",
      () =>
        AutoMovieMotionHumanBearing.couple(a, {
          ...props("bearer", a),
          key: {
            ...PIGGYBACK,
            holds: [
              PIGGYBACK.holds[0],
              {
                ...PIGGYBACK.holds[1]!,
                grips: { type: "own", region: "wristRight" },
              },
            ],
          },
        }),
    ],
  ] as const) {
    const found: IAutoMovieMotionHumanRefusal | null = refusal(run);
    TestValidator.predicate(
      `${title} is refused on its axis`,
      found !== null && found.kind === kind && found.axis === axis,
    );
  }
}
