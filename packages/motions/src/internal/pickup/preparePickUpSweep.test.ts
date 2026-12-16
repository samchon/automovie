import { AutoMovieCoreBoneIndex, AutoMovieCoreFilmTolerance, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareAssembleHumanPosture } from "../body-kinematics/prepareAssembleHumanPosture";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareArm } from "../collider-audit/auto-movie-motion-human-audit-tangle/prepareArm";
import { prepareHumanColliderPlacement } from "../collider-placement/prepareHumanColliderPlacement";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import type { IPickUpSweepRun } from "./IPickUpSweepRun";
import type { IPickUpSweepUnread } from "./IPickUpSweepUnread";
import { preparePickUpSweep } from "./preparePickUpSweep";

/**
 * A smooth excursion of `degrees` over `span` seconds from `from`, peaking
 * halfway: a cubic ease out of rest and back, with no rate at either end or
 * at the peak.
 */
function excursion(degrees: number, from: number, span: number): (time: number) => number {
  return (time: number): number => {
    const s: number = (time - from) / (span / 2);
    if (s <= 0 || s >= 2) return 0;
    const u: number = s <= 1 ? s : 2 - s;
    return degrees * u * u * (3 - 2 * u);
  };
}

/** The standing m-average with its left hand and fingers carried by an offset at each second. */
async function standing(): Promise<IStanding> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const { pose, posture } = motionActionContext(body, {}).entry;
  const resolve: ReturnType<typeof preparePoseBones> = preparePoseBones(body);
  const assemble: ReturnType<typeof prepareAssembleHumanPosture> = prepareAssembleHumanPosture(body);
  const still: IAutoMovieResolvedBones = resolve(pose);
  const chest: IAutoMovieVector3 = still[AutoMovieCoreBoneIndex.chest]!.worldPosition;
  const hand: IAutoMovieVector3 = still[AutoMovieCoreBoneIndex.leftHand]!.worldPosition;
  const tangle: ReturnType<typeof prepareArm> =
    prepareArm(body, "left", undefined, AutoMovieCoreFilmTolerance.SELF);
  const near: ReturnType<typeof prepareArm> = prepareArm(
    body, "left", undefined, AutoMovieCoreFilmTolerance.SELF - AutoMovieCoreFilmTolerance.REFINEMENT,
  );
  function carried(offset: (time: number) => IAutoMovieVector3): (time: number) => IAutoMovieResolvedBones {
    return (time: number): IAutoMovieResolvedBones => {
      const by: IAutoMovieVector3 = offset(time);
      return still.map((bone) =>
        bone !== undefined && /^left(Hand|Index|Little|Ring|Middle|Thumb)/.test(bone.bone)
          ? { ...bone, worldPosition: AutoMovieCoreVector3.add(bone.worldPosition, by) }
          : bone,
      );
    };
  }
  // The standing m-average reads clear through -6 degrees of added twist
  // and crosses its thigh with the index finger from -6.15, about a
  // millimetre deeper for each degree; it is near the body from -5.1.
  const [flexion, abduction, roll] = posture.joints.leftUpperArm ?? [0, 0, 0];
  function twisted(angle: (time: number) => number): (time: number) => IAutoMovieResolvedBones {
    return (time: number): IAutoMovieResolvedBones => resolve(assemble({
      ...posture,
      joints: { ...posture.joints, leftUpperArm: [flexion, abduction, roll + angle(time)] },
    }).pose);
  }
  return {
    still,
    tangle,
    near: (bones: IAutoMovieResolvedBones): boolean => near(bones) > 0,
    carried,
    twisted,
    // The hand from its rest to the chest's centre, scaled.
    inward: (share: number): IAutoMovieVector3 =>
      AutoMovieCoreVector3.scale(AutoMovieCoreVector3.subtract(chest, hand), share),
    // The hand at the chest's height, a forward distance from its centre.
    through: (forward: number): IAutoMovieVector3 =>
      AutoMovieCoreVector3.add(AutoMovieCoreVector3.subtract(chest, hand), { x: 0, y: 0, z: forward }),
    sweep: preparePickUpSweep(tangle, near, prepareHumanColliderPlacement(body)),
  };
}

interface IStanding {
  still: IAutoMovieResolvedBones;
  tangle: ReturnType<typeof prepareArm>;
  near: (bones: IAutoMovieResolvedBones) => boolean;
  carried: (offset: (time: number) => IAutoMovieVector3) => (time: number) => IAutoMovieResolvedBones;
  twisted: (angle: (time: number) => number) => (time: number) => IAutoMovieResolvedBones;
  inward: (share: number) => IAutoMovieVector3;
  through: (forward: number) => IAutoMovieVector3;
  sweep: ReturnType<typeof preparePickUpSweep>;
}

/**
 * Hold `hold` degrees of twist over 0.03 to 0.08 s, ramped over 0.01 s on
 * either side, and add `bump` degrees between the reads at 0.05 s and 13/240
 * s: a cubic ease over 0.051 to 0.053 s.
 */
function nearing(hold: number, bump: number): (time: number) => number {
  const extra: (time: number) => number = excursion(bump, 0.051, 0.002);
  return (time: number): number =>
    hold * Math.max(0, Math.min(1, (time - 0.02) / 0.01, (0.09 - time) / 0.01)) + extra(time);
}

/**
 * Check that a sweep over the grid of 240 a second read again only the steps
 * between two readings that do not cross, either of them near, at most seven
 * more times each, and return how many steps it read again.
 */
function refinedBesideNear(
  times: readonly number[],
  shown: (time: number) => IAutoMovieResolvedBones,
  { tangle, near }: Pick<IStanding, "tangle" | "near">,
): number {
  const steps: Map<number, number> = new Map();
  for (const time of times) {
    const k: number = time * 240;
    if (Math.abs(k - Math.round(k)) < 1e-6) continue;
    steps.set(Math.floor(k), (steps.get(Math.floor(k)) ?? 0) + 1);
  }
  for (const [step, count] of steps) {
    const ends: IAutoMovieResolvedBones[] = [shown(step / 240), shown((step + 1) / 240)];
    assert.ok(ends.some(near) && ends.every((bones): boolean => tangle(bones) === 0), `${step}`);
    assert.ok(count <= 7, `${step}: ${count}`);
  }
  return steps.size;
}

/** The seconds of [from, to] at which a reader crosses, read 7680 times a second. */
function crossings(
  tangle: (bones: IAutoMovieResolvedBones) => number,
  read: (time: number) => IAutoMovieResolvedBones,
  from: number,
  to: number,
): number[] {
  const found: number[] = [];
  for (let k: number = Math.ceil(from * 7680); k <= to * 7680; ++k)
    if (tangle(read(k / 7680)) > 0) found.push(k / 7680);
  return found;
}

/** Count the reads of a reader. */
function counted(read: (time: number) => IAutoMovieResolvedBones | undefined): {
  read: (time: number) => IAutoMovieResolvedBones | undefined;
  times: number[];
} {
  const times: number[] = [];
  return {
    times,
    read: (time: number): IAutoMovieResolvedBones | undefined => {
      times.push(time);
      return read(time);
    },
  };
}

test("reads the arm 240 times a second, once at each instant, in time order", async () => {
  const { still, sweep } = await standing();
  const { read, times } = counted((): IAutoMovieResolvedBones => still);
  assert.equal(sweep([0, 1], read), undefined);
  // A second at 240 a second, with both ends, even where nothing moves.
  assert.equal(times.length, 241);
  assert.equal(times[0], 0);
  assert.equal(times.at(-1), 1);
  for (let k: number = 1; k < times.length; ++k)
    assert.ok(times[k - 1]! < times[k]! && times[k]! - times[k - 1]! <= 1 / 240 + 1e-12, `${times[k]}`);
});

test("reads a window at the instants of the whole grid, and at both its ends", async () => {
  const { still, sweep } = await standing();
  const whole = counted((): IAutoMovieResolvedBones => still);
  assert.equal(sweep([0, 0.4, 1], whole.read), undefined);
  const window = counted((): IAutoMovieResolvedBones => still);
  assert.equal(sweep([0, 0.4, 1], window.read, undefined, 0.3021, 0.6007), undefined);
  // A window shifts no read, so two readers of one grid agree where they overlap.
  assert.deepEqual(window.times, [
    0.3021,
    ...whole.times.filter((time: number): boolean => 0.3021 < time && time < 0.6007),
    0.6007,
  ]);
});

test("reads a step 1920 times a second beside a reading within a millimetre of the allowance", async () => {
  const { tangle, near, twisted, sweep } = await standing();
  // Held about half a millimetre short of the allowance, and pressed past it
  // for about a millisecond between two reads of 240 a second.
  const shown: (time: number) => IAutoMovieResolvedBones = twisted(nearing(-5.7, -1));
  for (let k: number = 0; k <= 240; ++k) assert.equal(tangle(shown(k / 240)), 0);
  const crossed: number[] = crossings(tangle, shown, 0, 0.1);
  assert.ok(crossed.length > 0 && 0.05 < crossed[0]! && crossed.at(-1)! < 13 / 240, `${crossed}`);
  const { read, times } = counted(shown);
  const run: IPickUpSweepRun | IPickUpSweepUnread | undefined = sweep([0, 1], read);
  assert.equal(run?.type, "run");
  if (run?.type !== "run") return;
  // The crossing lies between the clear readings of 7680 a second around it.
  assert.ok(crossed[0]! - 1 / 7680 < run.first && run.last < crossed.at(-1)! + 1 / 7680, `${run.first} ${run.last}`);
  assert.equal(run.degrees, tangle(run.bones));
  refinedBesideNear(times, shown, { tangle, near });
  // Without the press it reads clear, at 1920 a second only beside the hold.
  const held: (time: number) => IAutoMovieResolvedBones = twisted(nearing(-5.7, 0));
  const clear = counted(held);
  assert.equal(sweep([0, 1], clear.read), undefined);
  const steps: number = refinedBesideNear(clear.times, held, { tangle, near });
  assert.ok(steps > 0 && steps <= 0.07 * 240, `${steps}`);
  assert.equal(clear.times.length, 241 + 7 * steps);
});

test("misses a crossing within one step between two far readings", async () => {
  const { tangle, twisted, sweep } = await standing();
  // From rest, past the allowance and back between two reads of 240 a second.
  const shown: (time: number) => IAutoMovieResolvedBones = twisted(excursion(-7.5, 0.051, 0.002));
  assert.ok(crossings(tangle, shown, 0.05, 13 / 240).length > 0);
  const { read, times } = counted(shown);
  assert.equal(sweep([0, 1], read), undefined);
  assert.equal(times.length, 241);
});

test("finds a hand passing through the chest between two frame instants", async () => {
  const { tangle, near, carried, through, sweep } = await standing();
  // In front of the chest until 0.0375 s, behind its back from 0.0625 s.
  const shown: (time: number) => IAutoMovieResolvedBones = carried((time: number): IAutoMovieVector3 =>
    through(0.3 - 0.6 * Math.max(0, Math.min(1, (time - 0.0375) / 0.025))));
  for (const time of [0, 1 / 30, 2 / 30, 0.1]) assert.equal(tangle(shown(time)), 0);
  const { read, times } = counted(shown);
  const run: IPickUpSweepRun | IPickUpSweepUnread | undefined = sweep([0, 0.1], read);
  assert.equal(run?.type, "run");
  if (run?.type !== "run") return;
  assert.ok(1 / 30 < run.first && run.first <= run.time && run.time <= run.last && run.last < 2 / 30);
  assert.equal(run.degrees, tangle(shown(run.time)));
  assert.ok(run.degrees > 0);
  // No more reads of 240 a second than reach the first clear read after the
  // run, and finer ones only beside the chest.
  const frames: number[] = times.filter((time: number): boolean => Math.abs(240 * time - Math.round(240 * time)) < 1e-6);
  assert.ok(frames.length <= Math.round(240 * run.last) + 2, `${frames.length}`);
  refinedBesideNear(times, shown, { tangle, near });
});

test("finds an arm that crosses and returns to the same pose within one frame", async () => {
  const { tangle, twisted, sweep } = await standing();
  // Out of rest at the first frame and back by the second, peaking at
  // 0.05 s, the twelfth instant of 240 a second, and turning at most 810
  // degrees a second.
  const shown: (time: number) => IAutoMovieResolvedBones = twisted(excursion(-9, 1 / 30, 1 / 30));
  for (let frame: number = 0; frame <= 30; ++frame) assert.equal(tangle(shown(frame / 30)), 0);
  assert.ok(tangle(shown(12 / 240)) > 0);
  const { read, times } = counted(shown);
  const run: IPickUpSweepRun | IPickUpSweepUnread | undefined = sweep([0, 1], read);
  assert.equal(run?.type, "run");
  if (run?.type !== "run") return;
  assert.ok(1 / 30 < run.first && run.first <= run.time && run.time <= run.last && run.last < 2 / 30);
  assert.ok(Math.abs(run.time - 12 / 240) < 1e-9, `${run.time}`);
  assert.equal(run.degrees, tangle(shown(run.time)));
  // The first clear read after the run ends the sweep.
  assert.ok(Math.max(...times) <= run.last + 1 / 240 + 1e-9, `${Math.max(...times)}`);
});

test("reports the first run of crossings by its deepest read and stops after it", async () => {
  const { tangle, carried, inward, sweep } = await standing();
  // Toward the chest and back over 0.15 to 0.35 s, and again over 0.55 to 0.75 s.
  const shown: (time: number) => IAutoMovieResolvedBones = carried((time: number): IAutoMovieVector3 =>
    inward(Math.max(0, 1 - Math.abs(time - 0.25) / 0.1, 1 - Math.abs(time - 0.65) / 0.1)));
  const { read, times } = counted(shown);
  const run: IPickUpSweepRun | IPickUpSweepUnread | undefined = sweep([0, 1], read);
  assert.equal(run?.type, "run");
  if (run?.type !== "run") return;
  assert.ok(0.15 < run.first && run.first <= run.time && run.time <= run.last && run.last < 0.35);
  const within: number[] = times.filter((time: number): boolean => run.first <= time && time <= run.last);
  assert.ok(within.every((time: number): boolean => tangle(shown(time)) > 0));
  assert.equal(run.degrees, Math.max(...within.map((time: number): number => tangle(shown(time)))));
  assert.equal(run.degrees, tangle(run.bones));
  // The first clear read after the run ends the sweep.
  assert.ok(Math.max(...times) <= run.last + 1 / 240 + 1e-9, `${Math.max(...times)}`);
});

test("passes over the crossings its caller tolerates", async () => {
  const { carried, inward, sweep } = await standing();
  const shown: (time: number) => IAutoMovieResolvedBones = carried((time: number): IAutoMovieVector3 =>
    inward(Math.max(0, 1 - Math.abs(time - 0.25) / 0.1, 1 - Math.abs(time - 0.65) / 0.1)));
  const later: IPickUpSweepRun | IPickUpSweepUnread | undefined =
    sweep([0, 1], shown, (time: number): boolean => time < 0.5);
  assert.equal(later?.type, "run");
  if (later?.type !== "run") return;
  assert.ok(0.55 < later.first && later.last < 0.75);
  assert.equal(sweep([0, 1], shown, (): boolean => true), undefined);
});

test("stops at the first instant it cannot read", async () => {
  const { still, sweep } = await standing();
  const { read, times } = counted((time: number): IAutoMovieResolvedBones | undefined =>
    time < 0.5 ? still : undefined);
  const unread: IPickUpSweepRun | IPickUpSweepUnread | undefined = sweep([0, 1], read);
  assert.equal(unread?.type, "unread");
  if (unread?.type !== "unread") return;
  assert.ok(0.5 <= unread.time && unread.time < 0.5 + 1 / 240);
  assert.equal(times.at(-1), unread.time);
  assert.equal(times.filter((time: number): boolean => time >= 0.5).length, 1);
});
