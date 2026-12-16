import { AutoMovieCoreBoneIndex, AutoMovieCoreFilmTolerance, AutoMovieCoreMath, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareAssembleHumanPosture } from "../body-kinematics/prepareAssembleHumanPosture";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareArm } from "../collider-audit/auto-movie-motion-human-audit-tangle/prepareArm";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { preparedMotion } from "../test/motions/preparedMotion";
import { preparePickUpClearance } from "./preparePickUpClearance";

// A batter's pickup: the checked instants nearest the start are a quarter
// of the closure, 0.17 s, into the reach.
const CLOSED: number = 0.6893;
const OFF: number = 0.8393;
const LIFTED: number = 1.2639;
const END: number = 2.1356;

/**
 * Add `degrees` of twist to the left upper arm over 0.06 to 0.11 s, ramped
 * linearly from and back to none over 0.03 s on either side. The standing
 * m-average reads clear through -6 degrees and crosses its thigh with the
 * index finger from -7.
 */
function twist(degrees: number): (time: number) => number {
  return (time: number): number => degrees * Math.max(0, Math.min(1, (time - 0.03) / 0.03, (0.14 - time) / 0.03));
}

/**
 * Add `degrees` of twist over the second frame, 1/30 to 2/30 s, peaking at
 * 0.05 s, the twelfth instant of 240 a second: a cubic ease out of rest and
 * back, with no rate at either end or at the peak.
 */
function flick(degrees: number): (time: number) => number {
  return (time: number): number => {
    const s: number = (time - 1 / 30) * 60;
    if (s <= 0 || s >= 2) return 0;
    const u: number = s <= 1 ? s : 2 - s;
    return degrees * u * u * (3 - 2 * u);
  };
}

/**
 * Hold `hold` degrees of twist over 0.03 to 0.08 s, ramped over 0.01 s on
 * either side, and add `bump` degrees over 0.051 to 0.053 s, between the reads
 * at 0.05 s and 13/240 s: the same cubic ease. The standing m-average holds
 * its index finger about half a millimetre short of the skin allowance at
 * -5.7 degrees and crosses its thigh from -6.15.
 */
function pressing(hold: number, bump: number): (time: number) => number {
  return (time: number): number => {
    const s: number = (time - 0.051) * 1000;
    const u: number = s <= 1 ? s : 2 - s;
    return hold * Math.max(0, Math.min(1, (time - 0.02) / 0.01, (0.09 - time) / 0.01)) +
      (s <= 0 || s >= 2 ? 0 : bump * u * u * (3 - 2 * u));
  };
}

/** The standing entry with the left upper arm twisted at each second. */
function twisted(
  body: IAutoMovieMotionHumanBody,
  context: IAutoMovieMotionHumanActionContext,
  angle: (time: number) => number,
): (time: number) => IAutoMovieResolvedBones {
  const assemble: ReturnType<typeof prepareAssembleHumanPosture> = prepareAssembleHumanPosture(body);
  const resolve: ReturnType<typeof preparePoseBones> = preparePoseBones(body);
  const { posture } = context.entry;
  const [flexion, abduction, roll] = posture.joints.leftUpperArm ?? [0, 0, 0];
  return (time: number): IAutoMovieResolvedBones => {
    const shown: IAutoMovieMotionHumanPosture = {
      ...posture,
      joints: { ...posture.joints, leftUpperArm: [flexion, abduction, roll + angle(time)] },
    };
    return resolve(assemble(shown).pose);
  };
}

test("checks the displayed fingers on the film clock and excludes an abandoned grip", async () => {
  const body = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {}, { offset: 8 });
  const still: IAutoMovieResolvedBones = preparePoseBones(body)(context.entry.pose);
  const by: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
    still[AutoMovieCoreBoneIndex.chest]!.worldPosition,
    still[AutoMovieCoreBoneIndex.leftHand]!.worldPosition,
  );
  const blocked: IAutoMovieResolvedBones = still.map((bone) =>
    bone !== undefined && /^left(Hand|Index|Little|Ring|Middle|Thumb)/.test(bone.bone)
      ? { ...bone, worldPosition: AutoMovieCoreVector3.add(bone.worldPosition, by) }
      : bone,
  );
  const { verifyDisplayed } = preparePickUpClearance(context, "left", 1, 1.1, 1.5, 2);
  const visits: number[] = [];
  function bind(): (t: number) => IAutoMovieResolvedBones {
    return (t: number): IAutoMovieResolvedBones => {
      visits.push(t);
      return t === 9 ? blocked : still;
    };
  }
  const failure = verifyDisplayed(bind, { start: 8, end: 10 });
  assert.equal(failure?.length, 1);
  assert.equal(failure?.[0]?.location?.filmTime, 9);
  assert.match(failure![0]!.reason, /closure .* into .*mm reference/);
  const maximum: number = prepareArm(body, "left", undefined, AutoMovieCoreFilmTolerance.SELF)(blocked);
  assert.ok(maximum > 0);
  assert.equal(failure![0]!.value, maximum);
  visits.length = 0;
  assert.equal(verifyDisplayed(bind, { start: 8, end: 8.8 }), undefined);
  assert.ok(visits.every((t: number): boolean => t >= 8 && t < 8.8));
  assert.equal(visits.at(-1), AutoMovieCoreMath.adjacentFloat64(8.8, false));
  visits.length = 0;
  assert.equal(verifyDisplayed(bind, { start: 9.5, end: 10 }), undefined);
  assert.equal(visits.at(-1), AutoMovieCoreMath.adjacentFloat64(10, false));
});

test("finds the displayed arm crossing the body between the checked instants", async () => {
  const body = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {}, { offset: 3 });
  const { verifyDisplayed } = preparePickUpClearance(context, "left", CLOSED, OFF, LIFTED, END);
  const tangle: ReturnType<typeof prepareArm> = prepareArm(body, "left", undefined, AutoMovieCoreFilmTolerance.SELF);
  // Every frame step of the action is read at most eight times where the arm
  // stays far from the body, as at -5 degrees; the crossing at -9 ends the
  // reading early enough to stay within that too.
  const most: number = 8 * (Math.ceil(30 * END) + 8) + 1;
  const visits: number[] = [];
  function bind(degrees: number): () => (film: number) => IAutoMovieResolvedBones {
    const read: (time: number) => IAutoMovieResolvedBones = twisted(body, context, twist(degrees));
    return (): ((film: number) => IAutoMovieResolvedBones) => (film: number): IAutoMovieResolvedBones => {
      visits.push(film);
      return read(film - 3);
    };
  }
  const failure: readonly IAutoMovieMotionError[] | undefined =
    verifyDisplayed(bind(-9), { start: 3, end: 3 + END });
  assert.equal(failure?.length, 1);
  const film: number = failure![0]!.location!.filmTime!;
  assert.ok(3.05 <= film && film <= 3.12, `${film}`);
  assert.match(failure![0]!.reason, /approach at .* into .*mm past skin allowance \(after composition\)/);
  // The deepest reading is anywhere on the plateau.
  const plateau: number = tangle(twisted(body, context, twist(-9))(0.08));
  assert.ok(plateau > 0);
  assert.equal(failure![0]!.value, plateau);
  assert.ok(visits.length <= most, `${visits.length}`);
  visits.length = 0;
  assert.equal(verifyDisplayed(bind(-5), { start: 3, end: 3 + END }), undefined);
  assert.ok(visits.length <= most, `${visits.length}`);
  assert.ok(visits.every((t: number): boolean => t >= 3 && t < 3 + END));
  // The skin allowance holds through -6 degrees and gives way by -7.
  assert.equal(verifyDisplayed(bind(-6), { start: 3, end: 3 + END }), undefined);
  assert.equal(verifyDisplayed(bind(-7), { start: 3, end: 3 + END })?.length, 1);
  // A cut inside the crossing ends the reading before the cut.
  visits.length = 0;
  const cut: readonly IAutoMovieMotionError[] | undefined = verifyDisplayed(bind(-9), { start: 3, end: 3.08 });
  assert.equal(cut?.length, 1);
  const before: number = cut![0]!.location!.filmTime!;
  assert.ok(3.05 <= before && before < 3.08, `${before}`);
  assert.ok(visits.every((t: number): boolean => t < 3.08));
  // An interval opening after the crossing reads clear.
  assert.equal(verifyDisplayed(bind(-9), { start: 3.13, end: 3 + END }), undefined);
});

test("reads a cut and an admitted reach at the instants the clearance reads", async () => {
  const body = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {}, { offset: 3 });
  const { admit, verifyDisplayed } = preparePickUpClearance(context, "left", CLOSED, OFF, LIFTED, END);
  const still: IAutoMovieResolvedBones = preparePoseBones(body)(context.entry.pose);
  const visits: number[] = [];
  function bind(): (film: number) => IAutoMovieResolvedBones {
    return (film: number): IAutoMovieResolvedBones => {
      visits.push(film);
      return still;
    };
  }
  assert.equal(verifyDisplayed(bind, { start: 3, end: 3 + END }), undefined);
  const whole: number[] = [...visits];
  // A cut opening and closing between two reads shifts none between them.
  visits.length = 0;
  assert.equal(verifyDisplayed(bind, { start: 3.0123, end: 4.2 }), undefined);
  assert.deepEqual(visits, [
    3.0123,
    ...whole.filter((film: number): boolean => 3.0123 < film && film < 4.2),
    AutoMovieCoreMath.adjacentFloat64(4.2, false),
  ]);
  // The admitted reach is read after composition where it was read before.
  const admitted: ReturnType<typeof admit> = admit(preparedMotion.part(), preparedMotion.part());
  assert.equal(admitted.success, true);
  if (!admitted.success) return;
  visits.length = 0;
  const shown = admitted.value.tracks.at(-1);
  assert.equal(shown?.type, "posture");
  if (shown?.type !== "posture") return;
  assert.equal(shown.verifyDisplayed?.(bind, { start: 3, end: 3 + END }), undefined);
  assert.deepEqual(visits, whole);
});

test("refuses a composed arm crossing the body between the checked instants", async () => {
  const body = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {}, { offset: 3 });
  const { admit } = preparePickUpClearance(context, "left", CLOSED, OFF, LIFTED, END);
  function twisting(degrees: number): IAutoMovieMotionHumanPreparedPart {
    const rate: number = degrees / 0.03;
    return preparedMotion.part({
      tracks: [{
        type: "joint",
        start: 0.03,
        end: 0.14,
        bone: "leftUpperArm",
        blend: "add",
        angles: {
          times: [0.03, 0.06, 0.11, 0.14],
          width: 3,
          degree: 1,
          coefficients: [
            0, 0, 0, 0, 0, rate,
            0, 0, 0, 0, degrees, 0,
            0, 0, 0, 0, degrees, -rate,
          ],
        },
      }],
    });
  }
  const refused: ReturnType<typeof admit> = admit(preparedMotion.part(), twisting(-9));
  assert.equal(refused.success, false);
  if (refused.success) return;
  assert.equal(refused.errors.length, 1);
  const film: number = refused.errors[0]!.location!.filmTime!;
  assert.ok(3.05 <= film && film <= 3.12, `${film}`);
  assert.match(refused.errors[0]!.reason, /approach at .* \(no independent world-space arm track\)/);
  // The skin allowance holds through -6 degrees.
  assert.equal(admit(preparedMotion.part(), twisting(-6)).success, true);
});

// A pickup whose quarter closure, 0.2 s, falls on the sixth frame.
const FRAMED: readonly [number, number, number, number] = [0.8, 0.95, 1.3, 2];

test("finds a displayed arm that crosses and returns to the same pose within one frame", async () => {
  const body = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {}, { offset: 3 });
  const { verifyDisplayed } = preparePickUpClearance(context, "left", ...FRAMED);
  const tangle: ReturnType<typeof prepareArm> = prepareArm(body, "left", undefined, AutoMovieCoreFilmTolerance.SELF);
  const read: (time: number) => IAutoMovieResolvedBones = twisted(body, context, flick(-9));
  // Every frame reads the arm clear, and the peak between two of them does not.
  for (let frame: number = 0; frame <= 60; ++frame) assert.equal(tangle(read(frame / 30)), 0);
  assert.ok(tangle(read(12 / 240)) > 0);
  const failure: readonly IAutoMovieMotionError[] | undefined = verifyDisplayed(
    (): ((film: number) => IAutoMovieResolvedBones) => (film: number): IAutoMovieResolvedBones => read(film - 3),
    { start: 3, end: 5 },
  );
  assert.equal(failure?.length, 1);
  const film: number = failure![0]!.location!.filmTime!;
  assert.ok(3 + 1 / 30 < film && film < 3 + 2 / 30, `${film}`);
  assert.match(failure![0]!.reason, /approach at .* \(after composition\)/);
});

test("refuses a composed arm that crosses and returns to the same pose within one frame", async () => {
  const body = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {}, { offset: 3 });
  const { admit } = preparePickUpClearance(context, "left", ...FRAMED);
  // The same cubic ease, written as a prepared curve over its two halves.
  function flicking(degrees: number): IAutoMovieMotionHumanPreparedPart {
    const half: number = 1 / 60;
    const rise: number = 3 * degrees / half ** 2;
    const jerk: number = 2 * degrees / half ** 3;
    return preparedMotion.part({
      tracks: [{
        type: "joint",
        start: 1 / 30,
        end: 2 / 30,
        bone: "leftUpperArm",
        blend: "add",
        angles: {
          times: [1 / 30, 1 / 30 + half, 2 / 30],
          width: 3,
          degree: 3,
          coefficients: [
            0, 0, 0, 0, 0, 0, 0, 0, 0, 0, rise, -jerk,
            0, 0, 0, 0, 0, 0, 0, 0, degrees, 0, -rise, jerk,
          ],
        },
      }],
    });
  }
  const refused: ReturnType<typeof admit> = admit(preparedMotion.part(), flicking(-9));
  assert.equal(refused.success, false);
  if (refused.success) return;
  const film: number = refused.errors[0]!.location!.filmTime!;
  assert.ok(3 + 1 / 30 < film && film < 3 + 2 / 30, `${film}`);
  assert.match(refused.errors[0]!.reason, /approach at .* \(no independent world-space arm track\)/);
  assert.equal(admit(preparedMotion.part(), flicking(-6)).success, true);
});

test("finds an arm pressed past the allowance between two reads where it nears the body", async () => {
  const body = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {}, { offset: 3 });
  const { admit, verifyDisplayed } = preparePickUpClearance(context, "left", ...FRAMED);
  const tangle: ReturnType<typeof prepareArm> = prepareArm(body, "left", undefined, AutoMovieCoreFilmTolerance.SELF);
  const read: (time: number) => IAutoMovieResolvedBones = twisted(body, context, pressing(-5.7, -1));
  // Every read of 240 a second is clear, and the press between two of them
  // crosses for about a millisecond.
  for (let k: number = 0; k <= 48; ++k) assert.equal(tangle(read(k / 240)), 0);
  const crossed: number[] = [];
  for (let k: number = 384; k <= 416; ++k) if (tangle(read(k / 7680)) > 0) crossed.push(k / 7680);
  assert.ok(crossed.length > 0 && 0.05 < crossed[0]! && crossed.at(-1)! < 13 / 240, `${crossed}`);
  // The crossing lies between the clear readings of 7680 a second around it.
  function within(film: number): boolean {
    return crossed[0]! - 1 / 7680 < film - 3 && film - 3 < crossed.at(-1)! + 1 / 7680;
  }
  function bind(angle: (time: number) => number): () => (film: number) => IAutoMovieResolvedBones {
    const shown: (time: number) => IAutoMovieResolvedBones = twisted(body, context, angle);
    return (): ((film: number) => IAutoMovieResolvedBones) => (film: number): IAutoMovieResolvedBones => shown(film - 3);
  }
  const failure: readonly IAutoMovieMotionError[] | undefined = verifyDisplayed(bind(pressing(-5.7, -1)), { start: 3, end: 5 });
  assert.equal(failure?.length, 1);
  assert.ok(within(failure![0]!.location!.filmTime!), `${failure![0]!.location!.filmTime}`);
  assert.match(failure![0]!.reason, /approach at .* \(after composition\)/);
  assert.equal(verifyDisplayed(bind(pressing(-5.7, 0)), { start: 3, end: 5 }), undefined);
  // The same twist, written as a prepared curve: a ramp, a hold and the
  // press over its two halves.
  function holding(hold: number, bump: number): IAutoMovieMotionHumanPreparedPart {
    const half: number = 0.001;
    const rise: number = 3 * bump / half ** 2;
    const jerk: number = 2 * bump / half ** 3;
    const twist: number[][] = [
      [0, hold / 0.01, 0, 0],
      [hold, 0, 0, 0],
      [hold, 0, rise, -jerk],
      [hold + bump, 0, -rise, jerk],
      [hold, 0, 0, 0],
      [hold, -hold / 0.01, 0, 0],
    ];
    return preparedMotion.part({
      tracks: [{
        type: "joint",
        start: 0.02,
        end: 0.09,
        bone: "leftUpperArm",
        blend: "add",
        angles: {
          times: [0.02, 0.03, 0.051, 0.052, 0.053, 0.08, 0.09],
          width: 3,
          degree: 3,
          coefficients: twist.flatMap((segment: number[]): number[] => [0, 0, 0, 0, 0, 0, 0, 0, ...segment]),
        },
      }],
    });
  }
  const refused: ReturnType<typeof admit> = admit(preparedMotion.part(), holding(-5.7, -1));
  assert.equal(refused.success, false);
  if (refused.success) return;
  assert.ok(within(refused.errors[0]!.location!.filmTime!), `${refused.errors[0]!.location!.filmTime}`);
  assert.match(refused.errors[0]!.reason, /approach at .* \(no independent world-space arm track\)/);
  assert.equal(admit(preparedMotion.part(), holding(-5.7, 0)).success, true);
});
