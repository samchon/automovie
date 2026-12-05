import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionCoupling,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBearing,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCarried,
  IAutoMovieMotionHumanCarriedCouplingPose,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanRefusal,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPosture,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanAuthoring } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanBearing } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanBearing";
import { AutoMovieMotionHumanPhases } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPhases";
import { prepareReadHumanStance } from "../../../../../packages/motions/src/internal/foot-support/prepareReadHumanStance";
import { prepareCarriedHoldGeometry } from "../../../../../packages/motions/src/internal/assisted-transitions/prepareCarriedHoldGeometry";
import { prepareHumanCarriedCouplingPoseBones } from "../../../../../packages/motions/src/internal/assisted-transitions/placement/prepareHumanCarriedCouplingPoseBones";
import { prepareHumanCarriedCouplingPoseStance } from "../../../../../packages/motions/src/internal/assisted-transitions/placement/prepareHumanCarriedCouplingPoseStance";
import { prepareHumanCarriedCouplingPoseStood } from "../../../../../packages/motions/src/internal/assisted-transitions/placement/prepareHumanCarriedCouplingPoseStood";
import { prepareHumanCarriedGrip } from "../../../../../packages/motions/src/internal/body-kinematics/prepareHumanCarriedGrip";
import { AutoMovieMotionHumanRefusal } from "../../../../../packages/motions/src/law/AutoMovieMotionHumanRefusal";
import { prepareReadPreparedWeight } from "../../../../../packages/motions/src/internal/prepared-track-sampling/prepareReadPreparedWeight";
import { humanFrameHeading } from "../../../../../packages/motions/src/internal/reference-frames/humanFrameHeading";
import { humanFrameTurn } from "../../../../../packages/motions/src/internal/reference-frames/humanFrameTurn";
import { humanPostureHeading } from "../../../../../packages/motions/src/internal/body-kinematics/humanPostureHeading";
import {
  prepareHumanHandGoal,
} from "../../../../../packages/motions/src/internal/hand-kinematics/prepareHumanHandGoal";
import { prepareHumanLimbGoalWorld } from "../../../../../packages/motions/src/internal/limb-chain-placement/prepareHumanLimbGoalWorld";
import { prepareResolveHumanPosture } from "../../../../../packages/motions/src/internal/body-kinematics/prepareResolveHumanPosture";
import { motionCoupleContext } from "../../internal/motionCoupleContext";
import { motionHumanBody } from "../../internal/motionHumanBody";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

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
    start: "hold",
    end: "release",
    reach: "start",
    back: "end",
  });

  // 1. Load shares.
  // The borne body is lifted from the start and rides to the release.
  const borne: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanBearing.couple(b, {
      role: "borne",
      partners: PARTNERS,
      key: PIGGYBACK,
      phases: phases(b),
      start: "hold",
      end: "release",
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
  const bp = phases(b);
  const riding = readPart(b, bp, borne);
  const middle = (bp.time("hold") + bp.time("release")) / 2;
  const sternum = region(bodies.b, riding(middle), "sternum");
  const back = region(bodies.a, a.entry.posture, "upperBack");
  TestValidator.predicate(
    "the borne sternum lies on the bearer's upper back",
    Math.hypot(sternum.x - back.x, sternum.y - back.y, sternum.z - back.z) <=
      RIDE,
  );

  // 3. The lift settles onto the ride, over the bearer.
  const entry = b.entry.posture;
  const landed = riding(bp.time("hold"));
  const halfway = riding(bp.time("hold") / 2);
  TestValidator.predicate(
    "the lift leaves the entry and lands on the ride",
    vclose(riding(0).root, entry.root, 1e-9) &&
      vclose(region(bodies.b, landed, "sternum"), back, RIDE) &&
      vclose(region(bodies.b, riding(bp.time("hold") - 1e-6), "sternum"), back, RIDE),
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
  const left = riding(bp.time("release"));
  const stood = riding(bp.end * (1 - Number.EPSILON));
  TestValidator.predicate(
    "the set-down leaves the ride continuously",
    vclose(region(bodies.b, left, "sternum"), back, RIDE) &&
      vclose(region(bodies.b, riding(bp.time("release") + 1e-6), "sternum"), back, RIDE),
  );
  TestValidator.predicate(
    "the set-down stands the body on the floor straight below where it rode",
    nclose(stood.root.x, left.root.x, 1e-6) &&
      nclose(stood.root.z, left.root.z, 1e-6) &&
      nclose(stood.root.y, entry.root.y, 1e-6) &&
      vclose(region(bodies.b, stood, "sternum"), AutoMovieEngineVector3.add(region(bodies.b, entry, "sternum"), AutoMovieEngineVector3.subtract(stood.root, entry.root)), RIDE),
  );

  // 4b. A lowering lays the body on the floor.
  const lowered = (side: "supine" | "left"): IAutoMovieMotionHumanPosture =>
    readPart(b, bp, AutoMovieMotionHumanBearing.couple(b, {
      role: "borne",
      partners: PARTNERS,
      key: PIGGYBACK,
      phases: bp,
      start: "hold",
      end: "release",
      back: "end",
      down: { type: "lie", side },
    }))(bp.end * (1 - Number.EPSILON));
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
  const carrying: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanBearing.couple(a, props("bearer", a));
  TestValidator.predicate(
    "the bearer's law solves the borne law's coupling",
    solves.length === solved + 1 &&
      JSON.stringify(solves[solved]) === JSON.stringify(solves[0]),
  );

  // 6. The bearer's hands and stance follow the window.
  const bearer = readPart(a, phased, carrying);
  const held = bearer(phased.time("hold"));
  const released = bearer(phased.end * (1 - Number.EPSILON));
  const grips = carrying.contacts.filter((contact) => contact.kind === "grip");
  TestValidator.predicate(
    "both hands grip over the hold",
    grips.length === 2 && ["leftHand", "rightHand"].every((hand) =>
      grips.some((grip) => grip.part === hand &&
        nclose(grip.start, phased.time("hold") / phased.end, 1e-12) &&
        nclose(grip.end, phased.time("release") / phased.end, 1e-12))),
  );
  TestValidator.predicate(
    "the bearer takes the loaded stance and returns to its entry pitch",
    Math.abs(held.pitch - a.entry.posture.pitch) > 1e-6 &&
      nclose(released.pitch, a.entry.posture.pitch, 1e-6),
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
  const first: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanBearing.couple(a, trio("bearer", a));
  const second: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanBearing.couple(c, trio("second", c));
  const clasp = first.contacts.find(
    (w) =>
      w.kind === "grip" &&
      w.support.kind === "person" &&
      w.support.subject === "c" &&
      w.support.region === "wristLeft",
  );
  const hip = second.contacts.find(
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
      nclose(clasp.start, phased.time("hold") / phased.end, 1e-12) &&
      nclose(clasp.end, phased.time("release") / phased.end, 1e-12),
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
      nclose(readPart(a, phased, first)(middle).pitch, a.entry.posture.pitch, 1e-6) &&
      nclose(readPart(c, phases(c), second)(middle).pitch, c.entry.posture.pitch, 1e-6),
  );

  // 8. Two clasping hands meet under the borne region the clasp names, and
  // not where each would reach the other's wrist as it stands.
  const met: IClaspReading = claspGap(bodies, "lowerBack");
  const apart: IClaspReading = claspGap(bodies, undefined);
  TestValidator.predicate(
    `two clasping hands meet under the lower back (limit ${MEET} m, ${JSON.stringify(met)})`,
    met.gap <= MEET,
  );
  TestValidator.predicate(
    `clasping hands reach separate standing wrists without a named region (limit ${MEET} m, ${JSON.stringify(apart)})`,
    apart.gap > MEET,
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
          start: "release",
          end: "hold",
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
  const pose = AutoMovieMotionHumanPosture.prepareDisplay(body)(posture);
  const bone = body.poseResolution.prepareBones([frame.bone]).map(
    pose,
  )[AutoMovieEngineBoneIndex[frame.bone]]!;
  return AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(frame)(
    bone,
  );
}

function readPart(
  c: IAutoMovieMotionHumanActionContext,
  clock: IAutoMovieMotionHumanPhases<string>,
  part: IAutoMovieMotionHumanPreparedPart,
) {
  const read = AutoMovieMotionHumanEvaluator.prepareRead(
    c.body,
    preparePartMotion(c, clock, part),
  );
  return (time: number) => read(time, [], undefined, c.entry.posture);
}

/** Prepare a bearing part over the fixture's entered base. */
function preparePartMotion(
  c: IAutoMovieMotionHumanActionContext,
  clock: IAutoMovieMotionHumanPhases<string>,
  part: IAutoMovieMotionHumanPreparedPart,
): IAutoMovieMotionHumanPrepared {
  return AutoMovieMotionHumanAuthoring.prepare(c, {
    phases: clock,
    base: AutoMovieMotionHumanBase.entered(c, { phases: clock }),
    parts: [part],
  });
}

/** How far apart two locking palms may lie, metres: a hand's thickness. */
const MEET: number = 0.05;

interface IClaspHandReading {
  palm: IAutoMovieVector3;
  pelvis: IAutoMovieVector3;
  anchor: IAutoMovieRigidTransform;
  targetInAnchor?: IAutoMovieVector3;
  targetInWorld?: IAutoMovieVector3;
}

interface IClaspReading {
  gap: number;
  first: IClaspHandReading;
  second: IClaspHandReading;
  frame: IAutoMovieMotionCoupling.IBearerFrame;
  secondFloorOffset: IAutoMovieVector3;
  diagnostics?: { first: unknown; second: unknown };
}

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
): IClaspReading {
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
  ) => {
    const c: IAutoMovieMotionHumanActionContext = motionCoupleContext(
      who,
      cast,
      roles,
      solves,
    );
    const p: IAutoMovieMotionHumanPhases<string> = phases(c);
    const part = AutoMovieMotionHumanBearing.couple(c, {
      role: who === "a" ? "bearer" : "second",
      partners: TRIO,
      key,
      secondKey,
      phases: p,
      start: "hold",
      end: "release",
      reach: "start",
      back: "end",
    });
    return {
      c,
      motion: preparePartMotion(c, p, part),
      coupling: solves.at(-1)!,
    };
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
  const first: IAutoMovieResolvedBone = prepareHumanCarriedCouplingPoseStood(bodies.a)(
    still,
  )[AutoMovieEngineBoneIndex[coupling.anchor]]!;
  const own: IAutoMovieResolvedBone = prepareHumanCarriedCouplingPoseStood(bodies.c)(
    still,
  )[AutoMovieEngineBoneIndex[frame.anchor]]!;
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
  function observe(
    who: "a" | "c",
    role: "bearer" | "second",
    name: "palmRight" | "palmLeft",
    anchor: AutoMovieHumanoidBone,
  ): { reading: IClaspHandReading; diagnose: () => unknown } {
    const body: IAutoMovieMotionHumanBody = bodies[who];
    const surface = body.surfaces.regions[name];
    const planned = plan(staged, who);
    const read = AutoMovieMotionHumanEvaluator.prepareRead(
      body,
      planned.motion,
    );
    const show = AutoMovieMotionHumanPosture.prepareDisplay(body);
    const pose = show(read(middle, [], undefined, planned.c.entry.posture));
    const bones = body.poseResolution
      .prepareBones([surface.bone, anchor, "hips"])
      .map(pose);
    const { worldPosition: position, worldRotation: rotation } =
      bones[AutoMovieEngineBoneIndex[anchor]]!;
    const palm: IAutoMovieVector3 =
      AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
        surface,
      )(bones[AutoMovieEngineBoneIndex[surface.bone]]!);
    const target = coupling.contacts.find(
      (contact): boolean =>
        contact.kind === "bear" &&
        contact.on.role === role &&
        contact.on.region === name,
    )?.at;
    // `at` is measured in the first anchor. The second hand writes the same
    // point in its own anchor before either arm is fitted.
    const local: IAutoMovieVector3 | undefined =
      target === undefined || role === "bearer"
        ? target
        : AutoMovieEngineQuaternion.rotateVector(
            AutoMovieEngineQuaternion.inverse(frame.rotation),
            AutoMovieEngineVector3.subtract(target, frame.position),
          );
    return {
      reading: {
        palm,
        pelvis: bones[AutoMovieEngineBoneIndex.hips]!.worldPosition,
        anchor: { position, rotation },
        ...(local === undefined
          ? {}
          : {
              targetInAnchor: local,
              targetInWorld: AutoMovieEngineVector3.add(
                position,
                AutoMovieEngineQuaternion.rotateVector(rotation, local),
              ),
            }),
      },
      diagnose: () => {
        try {
          return diagnoseClaspHand(
            planned.c,
            planned.motion,
            bodies.b,
            planned.coupling,
            role,
            role === "bearer" ? key : secondKey,
            middle,
            pose,
          );
        } catch (error: unknown) {
          return { error: String(error) };
        }
      },
    };
  }
  const firstPalm = observe("a", "bearer", "palmRight", coupling.anchor);
  const secondPalm = observe("c", "second", "palmLeft", frame.anchor);
  const gap: number = AutoMovieEngineVector3.distance(
    firstPalm.reading.palm,
    secondPalm.reading.palm,
  );
  return {
    gap,
    first: firstPalm.reading,
    second: secondPalm.reading,
    frame,
    secondFloorOffset: placed,
    ...(at === undefined || gap <= MEET
      ? {}
      : { diagnostics: { first: firstPalm.diagnose(), second: secondPalm.diagnose() } }),
  };
}

/** Trace the failed named hold from its arm writer through display. */
function diagnoseClaspHand(
  c: IAutoMovieMotionHumanActionContext,
  motion: IAutoMovieMotionHumanPrepared,
  borne: IAutoMovieMotionHumanBody,
  coupling: IAutoMovieMotionCoupling,
  role: "bearer" | "second",
  key: IAutoMovieMotionHumanBearing.ICoupleKey,
  time: number,
  displayed: IAutoMoviePose,
): unknown {
  const { body } = c;
  const side = role === "bearer" ? "right" : "left";
  const limb = `${side}Arm` as const;
  const slot = side === "left" ? 0 : 1;
  const hand =
    body.surfaces.regions[side === "left" ? "palmLeft" : "palmRight"];
  const upper = `${side}UpperArm` as const;
  const lower = `${side}LowerArm` as const;
  const track = motion.tracks.find(
    (part) => part.type === "posture" && part.name === "couple",
  );
  if (track?.type !== "posture")
    return { tracks: motion.tracks.map((part) => part.type) };
  const written = track.read(time);
  const merged = AutoMovieMotionHumanEvaluator.prepareSample(body, motion, false)(
    time,
    [],
    undefined,
    c.entry.posture,
  ).posture;

  // Reopen the named grip on the same stance and with the same tangent and
  // palm goal factories as the writer. The writer samples its prepared fit.
  const authored = key.holds[slot]!;
  const hold: IAutoMovieMotionHumanCarried.IHold = {
    ...authored.place,
    fingers: authored.fingers,
    shape: authored.shape,
  };
  const row: IAutoMovieMotionHumanCarried.IRow = {
    ...key,
    mine: key.rests!,
    theirs: key.on!,
    holds: slot === 0 ? [hold, null] : [null, hold],
  };
  const { anchor, places } = prepareCarriedHoldGeometry(borne, coupling, row)(
    role,
  );
  const anchorIndex: number = AutoMovieEngineBoneIndex[anchor];
  const anchorBones = prepareHumanCarriedCouplingPoseBones(body, anchor, [
    anchor,
  ]);
  const stance = prepareHumanCarriedCouplingPoseStance(body)({
    incline: 0,
    depth: 0,
  });
  const inverse = AutoMovieEngineQuaternion.inverse(
    anchorBones(stance)[anchorIndex]!.worldRotation,
  );
  const held = places[slot]!;
  const grip: IAutoMovieMotionHumanCarriedCouplingPose.IGrip = {
    ...held,
    normal: AutoMovieEngineQuaternion.rotateVector(inverse, {
      x: 0,
      y: -1,
      z: 0,
    }),
    forward:
      held.forward ??
      AutoMovieEngineQuaternion.rotateVector(inverse, { x: 0, y: 0, z: 1 }),
  };
  const tangent = prepareHumanCarriedGrip(
    body,
    side,
    anchor,
    hold,
    places[1 - slot] === null,
  )(stance, grip);
  const beneath = prepareReadHumanStance(c)(time);
  const frame = anchorBones(beneath)[anchorIndex]!;
  const rotate = (direction: IAutoMovieVector3): IAutoMovieVector3 =>
    AutoMovieEngineQuaternion.rotateVector(frame.worldRotation, direction);
  const world = prepareHumanHandGoal(body, side, {
    bend: "front",
    shape: hold.shape,
  })(
    beneath,
    {
      point: AutoMovieEngineVector3.add(frame.worldPosition, rotate(grip.point)),
      normal: rotate(grip.normal),
    },
    tangent === undefined ? undefined : rotate(tangent),
  );
  const unturn = AutoMovieEngineQuaternion.inverse(frame.worldRotation);
  const inAnchor = (point: IAutoMovieVector3): IAutoMovieVector3 =>
    AutoMovieEngineQuaternion.rotateVector(
      unturn,
      AutoMovieEngineVector3.subtract(point, frame.worldPosition),
    );
  const goal: IAutoMovieHumanLimbGoal = {
    ...world,
    point: inAnchor(world.point),
    bend: inAnchor(world.bend),
    rotation: AutoMovieEngineQuaternion.multiply(unturn, world.rotation!),
    on: anchor,
    clearanceOn: grip.clearance,
  };
  const open = prepareResolveHumanPosture(body)({
    ...beneath,
    limbs: { ...beneath.limbs, [limb]: goal },
  });
  const asked = prepareHumanLimbGoalWorld(body, limb)(open.pose, goal);
  const bones = body.poseResolution.prepareBones([upper, lower, hand.bone]);
  const palm = AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
    hand,
  );
  function contact(
    position: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion,
  ): IAutoMovieVector3 {
    return goal.contact === undefined
      ? position
      : AutoMovieEngineVector3.add(
          position,
          AutoMovieEngineQuaternion.rotateVector(rotation, goal.contact),
        );
  }
  function measure(pose: IAutoMoviePose) {
    const resolved = bones.map(pose);
    const wrist = resolved[AutoMovieEngineBoneIndex[hand.bone]]!;
    return {
      shoulder: resolved[AutoMovieEngineBoneIndex[upper]]!.worldPosition,
      elbow: resolved[AutoMovieEngineBoneIndex[lower]]!.worldPosition,
      wrist: wrist.worldPosition,
      palm: palm(wrist),
      contact: contact(wrist.worldPosition, wrist.worldRotation),
    };
  }
  function rawPose(posture: IAutoMovieMotionHumanPosture): IAutoMoviePose {
    return {
      skeleton: body.skeleton.id,
      root: AutoMovieEngineTransform.of(
        posture.root,
        humanPostureHeading(posture),
      ),
      joints: (Object.keys(posture.joints) as AutoMovieHumanoidBone[]).map(
        (bone) => {
          const [flexion, abduction, twist] = posture.joints[bone]!;
          return { bone, flexion, abduction, twist };
        },
      ),
    };
  }
  const fitted = measure(open.pose);
  function clearance(parts: readonly IAutoMovieMotionHumanColliders.IPlaced[]) {
    return parts.map(({ bone, pose, shapes }) => {
      const distances = shapes.map((shape) =>
        AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance(shape)(pose),
      );
      return {
        bone,
        goalWrist: Math.min(
          ...distances.map((distance) => distance(asked.point, asked.point)),
        ),
        openForearm: Math.min(
          ...distances.map((distance) => distance(fitted.elbow, fitted.wrist)),
        ),
      };
    });
  }
  return {
    track: {
      channels: track.channels,
      start: track.start,
      end: track.end,
      weight: prepareReadPreparedWeight(track)(time),
      openGoal: written.limbs[limb] ?? null,
    },
    goal: {
      anchor,
      wrist: asked.point,
      bend: asked.bend,
      rotation: asked.rotation,
      contact: contact(asked.point, asked.rotation!),
    },
    reach: {
      wristDistance: AutoMovieEngineVector3.distance(
        fitted.shoulder,
        asked.point,
      ),
      armLength: body.measure.upperArm + body.measure.forearm,
    },
    openBeforeProjection: fitted,
    openAfterProjection: measure(body.projection(open.pose)),
    openSeed: open.seeds[limb],
    rawWriter: measure(rawPose(written)),
    rawMerged: measure(rawPose(merged)),
    display: measure(displayed),
    colliders: {
      clear: clearance(asked.clear ?? []),
      rests: clearance(asked.rests ?? []),
    },
  };
}
