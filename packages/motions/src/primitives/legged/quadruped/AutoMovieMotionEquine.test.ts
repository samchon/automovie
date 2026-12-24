import {
  AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryQuaternion, AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionMovement,
  IAutoMovieMotionPlan,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieMotionEquine } from "./AutoMovieMotionEquine";
import { AutoMovieMotionEquineFace } from "./AutoMovieMotionEquineFace";
import { AutoMovieMotionLegged } from "./AutoMovieMotionLegged";
import { AutoMovieMotionQuadruped } from "./AutoMovieMotionQuadruped";
import { here } from "../../../internal/test/here";
import { heldPose, humanPerformer, motionSession } from "../../../internal/test/motions/humanPerformance";
import { HORSE_INPUTS } from "../../../internal/test/motions/horseInputs";
import {
  movementModel,
  playMovement,
  playMovementRig,
  playPlacedMovement,
} from "../../../internal/test/motions/entity/playMovement";
import { COB, HORSE as WARMBLOOD, horseRoute, horseSubject as subject } from "../../../internal/test/motions/leggedSubject";
import { movementRig } from "../../../internal/test/motions/movementRig";
import { readRig } from "../../../internal/test/motions/readRig";

const { FILM_SITE: SITE, FILM_SITE_ATTITUDE: ANGLE } = AutoMovieGeometryFilmToleranceOperations;
/** Degrees within which an authored angle comes back from its own key. */
const EXACT: number = 0.1;
const pinned = { leftEar: { x: 0, y: 0, z: -1 }, rightEar: { x: 0, y: 0, z: -1 } };

const TARGET: IAutoMovieMotionFrameTargetWorld = {
  type: "world",
  transform: {
    position: { x: 0.4, y: 0.6, z: 0.8 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  },
};

describe.each([
  ["a warmblood", WARMBLOOD, HORSE_INPUTS.horse.withersHeight],
  ["a cob", COB, HORSE_INPUTS.cob.withersHeight],
] as const)("%s", (_body, HORSE, withers) => {
  const horseSubject = () => subject(HORSE);

  /** Metres the trunk sinks at the least when it lies down: 0.4 m for the warmblood's 1.72 m. */
  const LOWERED: number = 0.4 / 1.72 * withers;

  function phases() {
    return { ...horseSubject(), start: 0, entry: 0.5, hold: 1, exit: 0.5 };
  }

  /** Both fore hooves drawn up under a raised forehand, metres. */
  const TUCK: AutoMovieMotionEquine.ITuck = { up: 0.9, back: 0.1 };

  /** Outer hooves first, as in a turn to the left. */
  const TURNING: AutoMovieMotionEquine.IOrder = ["rightFore", "leftFore", "rightHind", "leftHind"];

  /** Near side first, fore before hind. */
  const STEPPING: AutoMovieMotionEquine.IOrder = ["leftFore", "leftHind", "rightFore", "rightHind"];

  /** World points of the two hind hooves in a kick, metres. */
  const KICKED = { left: { x: 0.2, y: 0.9, z: -0.8 }, right: { x: -0.2, y: 0.9, z: -0.8 } };

  /** Something ahead and to the left that a planted animal turns to. */
  const ATTENDED: IAutoMovieMotionFrameTargetWorld = {
    type: "world",
    transform: { position: { x: 0.8, y: 1.6, z: 3 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };

  /** The middle of {@link phases}'s hold. */
  const HOLD: number = 1;

  function sided() {
    return { ...phases(), side: "left" as const };
  }

  function limbed() {
    return { ...phases(), limb: "leftFore" as const };
  }

  /** One played act, and what of its promise the rig shows, each true when kept. */
  type ActCase = readonly [
    name: string,
    build: () => IAutoMovieMotionMovement,
    reads: (plan: readRig.IPlan) => Readonly<Record<string, boolean>>,
  ];

  const HOOVES = ["leftFore", "rightFore", "leftHind", "rightHind"] as const;

  /** Whether the named hooves keep their places through the seconds. */
  const stands = (plan: readRig.IPlan, hooves: readonly string[], ...times: readonly number[]): boolean =>
    times.every((time) => hooves.every((hoof) => AutoMovieGeometryVector3.length(readRig.moved(plan, hoof, time)) <= SITE));

  /** Whether a hoof is displaced by a vector at a second. */
  const goes = (plan: readRig.IPlan, hoof: string, by: IAutoMovieVector3, time: number): boolean =>
    readRig.meets(readRig.moved(plan, hoof, time), by, SITE);

  /** Metres the trunk moves from the start to a second. */
  const shifted = (plan: readRig.IPlan, time: number): IAutoMovieVector3 =>
    AutoMovieGeometryVector3.subtract(plan.pose(time).root.position, plan.pose(plan.start).root.position);

  /** Which hooves are off the ground at a second. */
  const lifted = (plan: readRig.IPlan, time: number): string =>
    HOOVES.filter((hoof) => readRig.moved(plan, hoof, time).y > SITE).join();

  const swished = (carriage: "raised" | "clamped") =>
    AutoMovieMotionEquine.tail({ ...phases(), carriage, amplitude: 30 });

  const EQUINE_ACTS: readonly ActCase[] = [
    ["rear", () => AutoMovieMotionEquine.rear({ ...phases(), gather: 0.06, pitch: 30 }), (plan) => ({
      pitch: readRig.near(readRig.pitch(plan, HOLD), 30, EXACT),
      hinds: stands(plan, ["leftHind", "rightHind"], HOLD),
      fores: readRig.moved(plan, "leftFore", HOLD).y > 0.3 && readRig.moved(plan, "rightFore", HOLD).y > 0.3,
    })],
    ["buck", () => AutoMovieMotionEquine.buck({ ...phases(), gather: 0.06, pitch: 12, count: 2 }), (plan) => ({
      twice: [0.5, 1.5].every((time) => readRig.near(readRig.pitch(plan, time), -12, EXACT)),
      between: readRig.near(readRig.pitch(plan, 1), 0, EXACT),
      fores: stands(plan, ["leftFore", "rightFore"], 0.5, 1, 1.5),
      hinds: ["leftHind", "rightHind"].every((hoof) => readRig.moved(plan, hoof, 0.5).y > 0.1),
    })],
    ["shift", () => AutoMovieMotionEquine.shift({ ...phases(), shift: { x: 0.1, y: -0.03, z: 0.05 } }), (plan) => ({
      trunk: readRig.meets(shifted(plan, HOLD), { x: 0.1, y: -0.03, z: 0.05 }, SITE),
      hooves: stands(plan, HOOVES, HOLD),
    })],
    ["startle", () => AutoMovieMotionEquine.startle({ ...phases(), drop: 0.05, back: 0.06 }), (plan) => ({
      trunk: readRig.meets(shifted(plan, HOLD), { x: 0, y: -0.05, z: -0.06 }, SITE),
      level: readRig.near(readRig.pitch(plan, HOLD), 0, EXACT),
      hooves: stands(plan, HOOVES, HOLD),
    })],
    // Unlike a startle, a baulk sinks over the haunches and props the forelegs.
    ["baulk", () => AutoMovieMotionEquine.baulk({ ...phases(), pitch: 8, drop: 0.02, back: 0.12 }), (plan) => ({
      slope: readRig.near(readRig.pitch(plan, HOLD), 8, EXACT),
      // The trunk slopes about its shoulders, which go back and down as authored.
      back: readRig.meets(shoulders(plan, HOLD), { x: 0, y: -0.02, z: -0.12 }, SITE),
      hooves: stands(plan, HOOVES, HOLD),
    })],
    ["setBack", () => AutoMovieMotionEquine.setBack({ ...phases(), pitch: 20 }), (plan) => ({
      slope: readRig.near(readRig.pitch(plan, HOLD), 20, EXACT),
      hooves: stands(plan, HOOVES, HOLD),
    })],
    ["pesade", () => AutoMovieMotionEquine.air({ ...phases(), gather: 0.06, pitch: AutoMovieMotionEquine.AIR_PITCH.pesade.min, tuck: TUCK }), (plan) => ({
      pitch: readRig.near(readRig.pitch(plan, HOLD), 45, EXACT),
      fores: ["leftFore", "rightFore"].every((hoof) => goes(plan, hoof, { x: 0, y: TUCK.up, z: -TUCK.back }, HOLD)),
      hinds: stands(plan, ["leftHind", "rightHind"], HOLD),
    })],
    ["levade", () => AutoMovieMotionEquine.air({ ...phases(), gather: 0.06, pitch: AutoMovieMotionEquine.AIR_PITCH.levade.max, tuck: { up: 0.7, back: 0 } }), (plan) => ({
      pitch: readRig.near(readRig.pitch(plan, HOLD), 35, EXACT),
      fores: ["leftFore", "rightFore"].every((hoof) => goes(plan, hoof, { x: 0, y: 0.7, z: 0 }, HOLD)),
    })],
    // Two leaps share the hold, so the first flight passes its top at a quarter.
    ["courbette", () => AutoMovieMotionEquine.courbette({ ...phases(), leaps: 2, length: 0.35, pitch: 32.5, gather: 0.06, tuckHind: [-20, 55, 35, 0] }), (plan) => ({
      pitch: [0.75, 1, 1.25].every((time) => readRig.near(readRig.pitch(plan, time), 32.5, EXACT)),
      flights: [0.75, 1.25].every((time) => lifted(plan, time) === HOOVES.join()),
      landing: goes(plan, "leftHind", { x: 0, y: 0, z: 0.35 }, 1) && goes(plan, "rightHind", { x: 0, y: 0, z: 0.35 }, 1),
      fores: readRig.moved(plan, "leftFore", 1).y > 0.3,
      end: HOOVES.every((hoof) => goes(plan, hoof, { x: 0, y: 0, z: 0.7 }, plan.end)),
    })],
    // The hold of one second is the flight, which lifts the trunk g / 8 metres.
    ["capriole", () => AutoMovieMotionEquine.capriole({ ...phases(), gather: 0.06, tuckFore: [20, 50, 110, 20], kick: [-40, -30, -30, 0] }), (plan) => ({
      // The carpus folds back under the forearm and the elbow forward.
      tuck: ["leftFore", "rightFore"].every((hoof) =>
        readRig.effector(plan, hoof, HOLD).z < readRig.link(plan, hoof + "Cannon", HOLD).position.z &&
        readRig.link(plan, hoof + "Cannon", HOLD).position.z > readRig.link(plan, hoof + "Radius", HOLD).position.z),
      flight: lifted(plan, HOLD) === HOOVES.join(),
      height: readRig.near(shifted(plan, HOLD).y - shifted(plan, 0.5).y, 9.80665 / 8, SITE),
      kick: ["leftHind", "rightHind"].every((hoof) => readRig.moved(plan, hoof, HOLD).z < -0.2),
      end: stands(plan, HOOVES, plan.end),
    })],
    ["bow", () => AutoMovieMotionEquine.bow({ ...sided(), stretch: 0.3 }), (plan) => ({
      stretched: goes(plan, "leftFore", { x: 0, y: 0, z: 0.3 }, HOLD),
      lowered: readRig.pitch(plan, HOLD) < -10,
      knelt: readRig.link(plan, "rightForeCannon", HOLD).position.y < 0.15,
      hinds: stands(plan, ["leftHind", "rightHind"], HOLD),
    })],
    // Four transfers share the entry of half a second.
    ["stepAside", () => AutoMovieMotionEquine.stepAside({ ...sided(), lift: 0.08, width: 0.4, order: STEPPING }), (plan) => ({
      order: STEPPING.every((hoof, i) => lifted(plan, (i + 0.5) / 4 * 0.5) === hoof),
      lift: readRig.near(readRig.moved(plan, STEPPING[0], 0.0625).y, 0.08, SITE),
      end: HOOVES.every((hoof) => goes(plan, hoof, { x: 0.4, y: 0, z: 0 }, plan.end)),
    })],
    ["stepAside right", () => AutoMovieMotionEquine.stepAside({ ...phases(), side: "right", lift: 0.08, width: 0.3, order: ["leftHind", "rightFore", "leftFore", "rightHind"] }), (plan) => ({
      order: lifted(plan, 0.0625) === "leftHind" && lifted(plan, 0.1875) === "rightFore",
      end: HOOVES.every((hoof) => goes(plan, hoof, { x: -0.3, y: 0, z: 0 }, plan.end)),
    })],
    // Two hops of three transfers share the entry of half a second.
    ["hop", () => AutoMovieMotionEquine.hop({ ...phases(), lift: 0.08, pitch: 6, count: 2, length: 0.2, hind: "left" }), (plan) => ({
      order: ["leftFore,rightFore", "leftHind", "rightHind"].every((up, i) => lifted(plan, (i + 0.5) / 6 * 0.5) === up),
      pitch: readRig.near(readRig.pitch(plan, 0.5 / 12), 6, EXACT),
      end: HOOVES.every((hoof) => goes(plan, hoof, { x: 0, y: 0, z: 0.4 }, plan.end)),
    })],
    ["hop together", () => AutoMovieMotionEquine.hop({ ...phases(), lift: 0.08, pitch: 6, count: 1, length: 0.3, hind: "together" }), (plan) => ({
      order: ["leftFore,rightFore", "leftHind,rightHind"].every((up, i) => lifted(plan, (i + 0.5) / 2 * 0.5) === up),
      end: HOOVES.every((hoof) => goes(plan, hoof, { x: 0, y: 0, z: 0.3 }, plan.end)),
    })],
    // Two rounds of four transfers share the entry of half a second.
    ["spin", () => AutoMovieMotionEquine.spin({ ...phases(), round: 15, degrees: 30, about: "haunches", order: TURNING }), (plan) => ({
      turn: readRig.near(readRig.yaw(plan, plan.end), 30, EXACT),
      order: TURNING.every((hoof, i) => lifted(plan, (i + 0.5) / 8 * 0.5) === hoof),
      haunches: AutoMovieGeometryVector3.length(middle(plan, plan.end)) <= SITE,
    })],
    ["spin right", () => AutoMovieMotionEquine.spin({ ...phases(), round: 15, degrees: -15, about: "haunches", order: TURNING }), (plan) => ({
      turn: readRig.near(readRig.yaw(plan, plan.end), -15, EXACT),
    })],
    // About the middle the haunches swing out as far as the forehand.
    ["spin about the middle", () => AutoMovieMotionEquine.spin({ ...phases(), round: 15, degrees: 30, about: "centre", order: TURNING }), (plan) => {
      const ways = HOOVES.map((hoof) => readRig.moved(plan, hoof, plan.end));
      return {
        turn: readRig.near(readRig.yaw(plan, plan.end), 30, EXACT),
        centre: Math.hypot(...(["x", "y", "z"] as const).map((axis) => ways.reduce((sum, way) => sum + way[axis], 0) / 4)) <= SITE,
        haunches: AutoMovieGeometryVector3.length(middle(plan, plan.end)) > 0.1,
        order: TURNING.every((hoof, i) => lifted(plan, (i + 0.5) / 8 * 0.5) === hoof),
      };
    }],
    ["strike", () => AutoMovieMotionEquine.strike({ ...sided(), pitch: 30, point: { x: 0, y: 1, z: 1 } }), (plan) => ({
      hoof: readRig.meets(readRig.effector(plan, "leftFore", HOLD), { x: 0, y: 1, z: 1 }, SITE),
      pitch: readRig.near(readRig.pitch(plan, HOLD), 30, EXACT),
    })],
    ["kick", () => AutoMovieMotionEquine.kick({ ...phases(), pitch: 15, points: KICKED }), (plan) => ({
      left: readRig.meets(readRig.effector(plan, "leftHind", HOLD), KICKED.left, SITE),
      right: readRig.meets(readRig.effector(plan, "rightHind", HOLD), KICKED.right, SITE),
      fores: stands(plan, ["leftFore", "rightFore"], HOLD),
    })],
    // Six metres at the walk's first speed of 1 m/s, then half a second still and
    // a rise of one second.
    ["fall", () => AutoMovieMotionEquine.fall({
      ...horseSubject(), trajectory: horseRoute(6), side: "left", start: 0, drop: 0.5, still: 0.5, rise: 1, chest: 0.6,
    }), (plan) => ({
      down: [0.5, 3, 6.5].every((time) => readRig.leftSide(plan, time) < -0.99),
      slides: readRig.near(plan.pose(6).root.position.z - plan.pose(0.5).root.position.z, 5.5, SITE),
      still: readRig.meets(plan.pose(6.5).root.position, plan.pose(6.1).root.position, SITE),
      chest: Math.abs(readRig.leftSide(plan, 7.1)) < 0.01 && plan.pose(7.1).root.position.y < plan.pose(0).root.position.y - LOWERED,
      up: readRig.near(plan.pose(plan.end).root.position.y, plan.pose(0).root.position.y, SITE),
    })],
    ["rise", () => AutoMovieMotionEquine.rise({ ...horseSubject(), start: 0, rise: 1, side: "left", chest: 0.4 }), (plan) => ({
      side: readRig.leftSide(plan, 0) < -0.99,
      chest: Math.abs(readRig.leftSide(plan, 0.4)) < 0.01,
      up: plan.pose(1).root.position.y - plan.pose(0.4).root.position.y > LOWERED,
      hooves: HOOVES.every((hoof) => Math.abs(readRig.effector(plan, hoof, 1).y) <= SITE),
    })],
    ["rise from the chest", () => AutoMovieMotionEquine.rise({ ...horseSubject(), start: 0, rise: 1 }), (plan) => ({
      chest: [0, 0.5].every((time) => Math.abs(readRig.leftSide(plan, time)) < 0.01),
      up: plan.pose(1).root.position.y - plan.pose(0).root.position.y > LOWERED,
    })],
    ["kneel", () => AutoMovieMotionEquine.kneel(phases()), (plan) => ({
      knees: ["leftForeCannon", "rightForeCannon"].every((carpus) => Math.abs(readRig.link(plan, carpus, HOLD).position.y) < 0.1),
      hinds: stands(plan, ["leftHind", "rightHind"], HOLD),
      lowered: readRig.pitch(plan, HOLD) < -10,
    })],
    ["lie", () => AutoMovieMotionEquine.lie({ ...phases(), side: "left", rolled: { from: 0.4, to: 0.6 } }), (plan) => ({
      chest: [0.5, 1.5].every((time) => Math.abs(readRig.leftSide(plan, time)) < 0.01),
      side: [0.9, 1, 1.1].every((time) => readRig.leftSide(plan, time) < -0.99),
      low: shifted(plan, 0.5).y < -LOWERED,
      up: stands(plan, HOOVES, plan.end),
    })],
    ["lie on the chest", () => AutoMovieMotionEquine.lie(phases()), (plan) => ({
      chest: [0.5, 1, 1.5].every((time) => Math.abs(readRig.leftSide(plan, time)) < 0.01 && shifted(plan, time).y < -LOWERED),
    })],
    // Lying on the chest, a horse has its elbows on the ground.
    ["bear on the chest", () => AutoMovieMotionEquine.lie(phases()), (plan) => ({
      elbows: ["leftForeRadius", "rightForeRadius"].every((elbow) => readRig.link(plan, elbow, HOLD).position.y < 0.1 * withers),
    })],
    ["lift", () => AutoMovieMotionEquine.lift({ ...limbed(), goal: { point: { x: 0, y: 0.35, z: -0.2 }, frame: "rest" } }), (plan) => ({
      held: [0.5, 1, 1.5].every((time) => goes(plan, "leftFore", { x: 0, y: 0.35, z: -0.2 }, time)),
      others: stands(plan, ["rightFore", "leftHind", "rightHind"], HOLD),
    })],
    ["lift hind into a hand", () => AutoMovieMotionEquine.lift({ ...phases(), limb: "rightHind", goal: { point: { x: -0.25, y: 0.4, z: -0.9 }, frame: "world" } }), (plan) => ({
      held: readRig.meets(readRig.effector(plan, "rightHind", HOLD), { x: -0.25, y: 0.4, z: -0.9 }, SITE),
    })],
    ["cowKick", () => AutoMovieMotionEquine.cowKick({ ...sided(), goal: { point: { x: 0, y: 0.4, z: 0.4 }, frame: "rest" } }), (plan) => ({
      hoof: goes(plan, "leftHind", { x: 0, y: 0.4, z: 0.4 }, HOLD),
      // Unlike a lift, the hoof passes and is already on its way back.
      passes: readRig.moved(plan, "leftHind", 1.5).y < 0.3,
      others: stands(plan, ["leftFore", "rightFore", "rightHind"], HOLD),
    })],
    ["rest", () => AutoMovieMotionEquine.rest({ ...sided(), forward: 0.05 }), (plan) => ({
      hoof: goes(plan, "leftHind", { x: 0, y: 0, z: 0.05 }, HOLD),
      others: stands(plan, ["leftFore", "rightFore", "rightHind"], HOLD),
    })],
    // Two strokes are ahead, behind, ahead, behind at thirds of the hold.
    ["paw", () => AutoMovieMotionEquine.paw({ ...sided(), strokes: 2, ahead: 0.12, behind: 0.08 }), (plan) => ({
      ahead: [0.5, 0.5 + 2 / 3].every((time) => goes(plan, "leftFore", { x: 0, y: 0, z: 0.12 }, time)),
      behind: [0.5 + 1 / 3, 1.5].every((time) => goes(plan, "leftFore", { x: 0, y: 0, z: -0.08 }, time)),
    })],
    ["stamp", () => AutoMovieMotionEquine.stamp({ ...limbed(), height: 0.12 }), (plan) => ({
      up: goes(plan, "leftFore", { x: 0, y: 0.12, z: 0 }, HOLD),
      down: stands(plan, HOOVES, plan.end),
    })],
    ["campOut", () => AutoMovieMotionEquine.campOut({ ...phases(), back: 0.2, tail: 40 }), (plan) => ({
      hinds: ["leftHind", "rightHind"].every((hoof) => goes(plan, hoof, { x: 0, y: 0, z: -0.2 }, HOLD)),
      fores: stands(plan, ["leftFore", "rightFore"], HOLD),
      tail: readRig.near(readRig.degrees(plan, "tail", "x", HOLD), 40, EXACT),
    })],
    ["carry", () => AutoMovieMotionEquine.carry({ ...phases(), neck: -25, head: -10 }), (plan) => ({
      neck: readRig.near(readRig.degrees(plan, "neck", "x", HOLD), -25, EXACT),
      head: readRig.near(readRig.degrees(plan, "head", "x", HOLD), -10, EXACT),
    })],
    ["tail raised", () => swished("raised"), (plan) => ({
      raised: readRig.near(readRig.degrees(plan, "tail", "x", HOLD), 30, EXACT),
    })],
    ["tail clamped", () => swished("clamped"), (plan) => ({
      clamped: readRig.near(readRig.degrees(plan, "tail", "x", HOLD), -30, EXACT),
    })],
    ["tail swished", () => AutoMovieMotionEquine.tail({ ...phases(), carriage: "swish", amplitude: 30, rate: 1 }), (plan) => {
      // One swing out and back in the hold, both ways, within its excursion.
      const swing = readRig.times(0.5, 1.5, 41).map((time) => readRig.degrees(plan, "tail", "z", time));
      return {
        out: Math.max(...swing) > 14 && Math.min(...swing) < -14,
        within: swing.every((angle) => Math.abs(angle) <= 30),
        turns: swing.slice(1).filter((angle, i) => angle < 0 && swing[i]! >= 0).length === 1,
      };
    }],
    // At 3 Hz the neck passes from one side to the other in a sixth of a second.
    ["shake", () => AutoMovieMotionEquine.shake({ ...phases(), neck: 25, trunk: 6, rate: 3 }), (plan) => {
      const [a, b] = [1 + 1 / 12, 1 + 3 / 12] as const;
      const neck = readRig.between(readRig.turn(plan, "neck", a), readRig.turn(plan, "neck", b));
      const trunk = readRig.between(plan.pose(a).root.rotation, plan.pose(b).root.rotation);
      return {
        neck: neck > 40 && neck <= 50,
        trunk: trunk > 9.6 && trunk <= 12,
        hooves: stands(plan, HOOVES, a, b),
      };
    }],
    ["twitch", () => AutoMovieMotionEquine.twitch({
      ...horseSubject(), ...AutoMovieMotionEquine.TWITCH, at: TARGET, start: 0, end: 1, rise: 0.2, duration: 0.8, amplitude: 0.01,
    }), (plan) => {
      const slide = (time: number): number => plan.skin!(time).twitches[0]?.slide ?? 0;
      return {
        peak: readRig.near(slide(0.2), 0.01, 1e-9),
        rises: slide(0.1) > 0 && slide(0.1) < 0.01 && slide(0.5) < 0.01,
        still: slide(0.8) === 0,
        below: (plan.skin!(0.2).twitches[0]?.offset.y ?? 0) < 0,
        stands: stands(plan, HOOVES, 0.2),
      };
    }],
  ];

  /** How far the trunk carried the middle of the standing shoulder joints, world metres. */
  function shoulders(plan: readRig.IPlan, time: number): IAutoMovieVector3 {
    const [left, right] = [readRig.link(plan, "leftForeHumerus", plan.start), readRig.link(plan, "rightForeHumerus", plan.start)];
    const stood = AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.add(left.position, right.position), 0.5);
    const { position, rotation } = plan.pose(time).root;
    const arm = AutoMovieGeometryVector3.subtract(stood, plan.pose(plan.start).root.position);
    return AutoMovieGeometryVector3.subtract(
      AutoMovieGeometryVector3.add(position, AutoMovieGeometryQuaternion.rotateVector(rotation, arm)), stood,
    );
  }

  /** Where the middle of the hind hooves went, metres along the ground. */
  function middle(plan: readRig.IPlan, time: number): IAutoMovieVector3 {
    const [left, right] = [readRig.moved(plan, "leftHind", time), readRig.moved(plan, "rightHind", time)];
    return { x: (left.x + right.x) / 2, y: 0, z: (left.z + right.z) / 2 };
  }

  test.each(EQUINE_ACTS)("equine act %s does what it promises", (name, build, reads): void => {
    kept(name, reads(playMovementRig(build(), HORSE)));
  });

  /** Fail with the names of the reads that do not hold. */
  function kept(name: string, reads: Readonly<Record<string, boolean>>): void {
    assert.deepEqual(Object.keys(reads).filter((key) => !reads[key]), [], name);
  }

  /** A hoof and a muzzle find a site of another entity wherever the scene puts it. */
  test("a lifted hoof and the muzzle meet a site of another entity", (): void => {
    for (const place of [{ x: 0.12, y: 1.5, z: 1.42 }, { x: -0.1, y: 1.3, z: 1.5 }]) {
      const moved = playPlacedMovement(
        AutoMovieMotionEquineFace.muzzle({ ...phases(), point: { type: "site", entity: "bucket", site: "rim" } }),
        staged(place), HORSE,
      );
      if (!moved.success) assert.fail(JSON.stringify(moved.errors));
      assert.ok(readRig.meets(moved.value.bodies.at(-1)!.frame("effector", "muzzle", HOLD)!.position, place, SITE));
    }
    // A fifth of its height up and a tenth back from where the hoof stands.
    const standing = readRig.effector(playMovementRig(AutoMovieMotionEquine.stamp({ ...limbed(), height: 0.12 }), HORSE), "leftFore", 0);
    const place = { x: standing.x, y: 0.2 * withers, z: standing.z - 0.1 * withers };
    const moved = playPlacedMovement(
      AutoMovieMotionEquine.lift({ ...limbed(), goal: { point: { type: "site", entity: "bucket", site: "rim" }, frame: "world" } }),
      staged(place), HORSE,
    );
    if (!moved.success) assert.fail(JSON.stringify(moved.errors));
    assert.ok(readRig.meets(moved.value.bodies.at(-1)!.frame("effector", "leftFore", HOLD)!.position, place, SITE));
  });

  /** A bucket with one site at its origin, set down at a place while a groom stands by. */
  function staged(position: IAutoMovieVector3): IAutoMovieMotionPlan.IProps {
    const affordance = {
      id: "rim", kind: "hook" as const, extent: null,
      frame: { translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
    };
    const bucket = movementModel(movementRig.entity(
      "bucket",
      [movementRig.bone("base", null, { x: 0, y: 0, z: 0 }, { type: "fixed" })],
      { sites: [{ id: "rim", link: "base", affordance }] },
    ));
    const location = here();
    const performance = motionSession().motion.author.prepare({
      type: "performance", id: "stable", location,
      performers: [humanPerformer(location, "groom", [heldPose("stand", 2)], {
        position: { x: 3, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
      })],
      props: [{
        id: "bucket", location, subject: bucket.declaration, points: {}, fixed: true,
        frame: { position, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      }],
    });
    if (!performance.success) assert.fail(JSON.stringify(performance.errors));
    return { performance: performance.value };
  }

  /** Idle repeats its authored habits over the standing window and seed. */
  test("equine act idle compiles recurring habits over its window", (): void => {
    const subject = horseSubject();
    const movement = AutoMovieMotionEquine.idle({
      seed: "idle", start: 0, end: 4,
      acts: [{
        forms: [AutoMovieMotionEquine.rest({
          ...subject, start: 0, entry: 0.5, hold: 1, exit: 0.5, side: "left", forward: 0.05,
        })],
        often: { type: "rate", rate: 30 },
      }],
    });
    assert.equal(movement.type, "recurring");
    assert.equal(movement.acts.length, 1);
    const plan = playMovementRig(movement, HORSE);
    const rested = readRig.times(0, 4, 81).map((time) => readRig.near(readRig.moved(plan, "leftHind", time).z, 0.05, SITE));
    // The habit comes, and the horse also stands square between.
    assert.ok(rested.includes(true) && rested.includes(false));
  });

  /** A halter hitch passes the end through the ring and may lock the bight. */
  test("equine act tie declares a locked halter hitch with the authored passes", (): void => {
    const movement = AutoMovieMotionEquine.tie({
      id: "lead",
      radius: 0.008,
      length: 4,
      from: TARGET,
      to: TARGET,
      between: 0.7,
      start: 0,
      crossings: AutoMovieMotionEquine.HALTER_HITCH.locked,
      pass: 1,
    });
    assert.equal(movement.type, "hitch");
    assert.ok("crossings" in movement.passes);
    assert.deepEqual(movement.passes.crossings.map(({ past, way }) => `${way} ${past}`),
      ["through anchor", "across strands", "behind strands", "through loop", "through bight"]);
    assert.deepEqual([movement.passes.start, movement.passes.pass], [0, 1]);
    const moved = playMovement(movement);
    assert.ok(moved.success, moved.success ? undefined : JSON.stringify(moved.errors));
  });

  /** The played lead runs through the ring once tied, never grows, and comes away when its end is pulled. */
  test("equine act tie lays the lead through its ring and lets it go", (): void => {
    const from = { x: 0, y: 1.3, z: 0.5 };
    const frame = (position: IAutoMovieVector3): IAutoMovieMotionFrameTargetWorld => ({
      type: "world", transform: { position, rotation: TARGET.transform.rotation },
    });
    const tied = (hitch: "slipped" | "locked", ring: IAutoMovieVector3, radius: number, between: number = 0.7) =>
      playMovement(AutoMovieMotionEquine.tie({
        id: "lead", radius, length: 4, from: frame(from), to: frame(ring), between, start: 0,
        crossings: AutoMovieMotionEquine.HALTER_HITCH[hitch], pass: 0.8, release: { start: 6, end: 7 },
      }));
    const played = (...props: Parameters<typeof tied>) => {
      const moved = tied(...props);
      if (!moved.success) assert.fail(JSON.stringify(moved.errors));
      return (time: number): readonly IAutoMovieVector3[] => moved.value.line!.points(time)!;
    };
    for (const [ring, radius] of [[{ x: 0.1, y: 1.3, z: 0 }, 0.008], [{ x: -0.2, y: 1.5, z: 0.1 }, 0.006]] as const) {
      const [slipped, locked] = [played("slipped", ring, radius), played("locked", ring, radius)];
      for (const points of [slipped, locked]) {
        const off = (time: number): number => Math.min(...points(time).map((point) => AutoMovieGeometryVector3.distance(point, ring)));
        assert.ok(off(0) > 0.1, "the lead begins at the ring");
        assert.ok(off(5) <= 2 * radius, `the tied lead passes ${off(5)} m from the ring`);
        for (const time of [0, 0.5, 2.2, 5, 6.4, 7]) {
          const way = points(time).slice(1).reduce((sum, point, i) => sum + AutoMovieGeometryVector3.distance(point, points(time)[i]!), 0);
          assert.ok(Math.abs(way - 4) <= 1e-6, `the lead is ${way} m long at ${time} s`);
        }
        assert.deepEqual(points(7), points(0));
      }
      // The locked end goes on through the bight, which takes more of the lead.
      const loose = (points: typeof slipped): number => points(5).at(-2)!.y - points(5).at(-1)!.y;
      assert.ok(loose(locked) < loose(slipped) - 4 * radius, `${loose(locked)} and ${loose(slipped)} m hang free`);
      assert.deepEqual(played("locked", ring, radius)(3.3), locked(3.3));
    }
    assert.equal(tied("locked", { x: 0.1, y: 1.3, z: 0 }, 0.008, 5).success, false);
  });

  /** A half hitch carries its end, not a bight, through the loop. */
  test("equine act tie lays another knot by its own crossings", (): void => {
    const [through, across, behind] = AutoMovieMotionEquine.HALTER_HITCH.slipped;
    const moved = playMovement(AutoMovieMotionEquine.tie({
      id: "lead", radius: 0.008, length: 4, from: TARGET, to: TARGET, between: 0.7, start: 0, pass: 1,
      crossings: [through!, across!, behind!, { carry: "end", past: "loop", way: "through" }],
    }));
    if (!moved.success) assert.fail(JSON.stringify(moved.errors));
    assert.ok(moved.value.line!.points(4)!.length > 2, "no crossing is laid");
  });

  /** The direction of an ear's axis, read in the head's frame. */
  const ear = (plan: readRig.IPlan, id: string): IAutoMovieVector3 =>
    AutoMovieGeometryQuaternion.rotateVector(
      AutoMovieGeometryQuaternion.inverse(readRig.link(plan, "head", HOLD).rotation),
      AutoMovieGeometryQuaternion.rotateVector(readRig.link(plan, id, HOLD).rotation, { x: 0, y: 1, z: 0 }),
    );

  const THREATENED = { x: 0.9, y: 1.7, z: 3 };

  const FACE_ACTS: readonly ActCase[] = [
    ["ears", () => AutoMovieMotionEquineFace.ears({ ...phases(), ears: { leftEar: { x: 0, y: 0, z: 1 }, rightEar: pinned.rightEar } }), (plan) => ({
      forward: readRig.meets(ear(plan, "leftEar"), { x: 0, y: 0, z: 1 }, 0.01),
      back: readRig.meets(ear(plan, "rightEar"), { x: 0, y: 0, z: -1 }, 0.01),
    })],
    // 47.1 chews a minute close the jaw three times in four seconds.
    ["jaw-chew", () => AutoMovieMotionEquineFace.jaw({ ...phases(), hold: 4, action: "chew", degrees: 6, perMinute: 47.1 }), (plan) => {
      const open = readRig.times(0.5, 4.5, 401).map((time) => readRig.degrees(plan, "jaw", "x", time));
      return {
        wide: Math.max(...open) > 5 && Math.max(...open) <= 6 + EXACT,
        shut: Math.min(...open) < 1 && Math.min(...open) >= -EXACT,
        count: open.slice(1).filter((angle, i) => angle < 3 && open[i]! >= 3).length === 3,
      };
    }],
    ["jaw-yawn", () => AutoMovieMotionEquineFace.jaw({ ...phases(), action: "yawn", degrees: 18 }), (plan) => ({
      open: readRig.near(readRig.degrees(plan, "jaw", "x", HOLD), 18, EXACT),
      shut: readRig.near(readRig.degrees(plan, "jaw", "x", 0), 0, EXACT),
    })],
    ["lip curl", () => AutoMovieMotionEquineFace.lip({ ...phases(), action: "curl", degrees: 45 }), (plan) => ({
      lip: readRig.near(readRig.degrees(plan, "lip", "x", HOLD), -45, EXACT),
    })],
    ["lip slack", () => AutoMovieMotionEquineFace.lip({ ...phases(), action: "slack", degrees: 8 }), (plan) => ({
      jaw: readRig.near(readRig.degrees(plan, "jaw", "x", HOLD), 8, EXACT),
    })],
    ["muzzle", () => AutoMovieMotionEquineFace.muzzle({ ...phases(), point: { x: 0.12, y: 1.5, z: 1.42 } }), (plan) => ({
      muzzle: readRig.meets(readRig.effector(plan, "muzzle", HOLD), { x: 0.12, y: 1.5, z: 1.42 }, SITE),
      hooves: stands(plan, HOOVES, HOLD),
    })],
    ...([1, -1] as const).map((side): ActCase => {
      const at = { ...THREATENED, x: side * THREATENED.x };
      return ["threaten " + (side > 0 ? "left" : "right"), () => AutoMovieMotionEquineFace.threaten({
        ...phases(), pinned,
        watch: { target: { type: "world", transform: { position: at, rotation: TARGET.transform.rotation } }, start: 0, end: 2, ease: 0.5 },
      }), (plan) => ({
        faces: readRig.aside(plan, "head", at, HOLD) <= ANGLE,
        ears: readRig.meets(ear(plan, "leftEar"), pinned.leftEar, 0.01) && readRig.meets(ear(plan, "rightEar"), pinned.rightEar, 0.01),
      })];
    }),
    // The author may turn the neck and leave the rest of the way to the watch.
    ["threaten by an authored turn", () => AutoMovieMotionEquineFace.threaten({
      ...phases(), pinned, turns: { neck: [0, 10, 0], head: [-5, 0, 0] },
      watch: { target: { type: "world", transform: { position: THREATENED, rotation: TARGET.transform.rotation } }, start: 0, end: 2, ease: 0.5 },
    }), (plan) => ({
      turns: readRig.forward(plan, "neck", HOLD).x > Math.sin(10 * Math.PI / 180) - 0.01,
      ears: readRig.meets(ear(plan, "leftEar"), pinned.leftEar, 0.01) && readRig.meets(ear(plan, "rightEar"), pinned.rightEar, 0.01),
    })],
  ];

  test.each(FACE_ACTS)("equine face %s shows its expression", (name, build, reads): void => {
    kept(name, reads(playMovementRig(build(), HORSE)));
  });

  const QUADRUPED_ACTS: readonly ActCase[] = [
    ["sit", () => AutoMovieMotionQuadruped.sit({ ...horseSubject(), start: 0, end: 1, seatedTurns: { tail: [10, 0, 0] } }), (plan) => ({
      haunches: Math.abs(readRig.effector(plan, "haunches", 1).y) <= SITE,
      fores: stands(plan, ["leftFore", "rightFore"], 1),
      tail: readRig.near(readRig.degrees(plan, "tail", "x", 1), 10, EXACT),
    })],
    ["stand", () => AutoMovieMotionQuadruped.stand({ ...horseSubject(), start: 0, end: 1 }), (plan) => ({
      haunches: Math.abs(readRig.effector(plan, "haunches", 0).y) <= SITE,
      up: readRig.near(readRig.pitch(plan, 1), 0, EXACT),
      fores: stands(plan, ["leftFore", "rightFore"], 1),
    })],
    ["lie", () => AutoMovieMotionQuadruped.lie({
      ...horseSubject(), start: 0, down: 1,
      roll: { posture: "lieRight", start: 1.5, reached: 2, leave: 2.5, end: 3 }, up: 3.5, end: 4,
    }), (plan) => ({
      chest: [1, 1.5, 3, 3.5].every((time) => Math.abs(readRig.leftSide(plan, time)) < 0.01 && shifted(plan, time).y < -LOWERED),
      side: [2, 2.25, 2.5].every((time) => readRig.leftSide(plan, time) > 0.99),
      up: stands(plan, HOOVES, 4),
    })],
    ["lie on the back", () => AutoMovieMotionQuadruped.lie({
      ...horseSubject(), start: 0, down: 1,
      roll: { posture: "supine", start: 1.5, reached: 2, leave: 2.5, end: 3 }, up: 3.5, end: 4,
    }), (plan) => ({
      chest: [1, 1.5, 3, 3.5].every((time) => readRig.axis(plan, { x: 0, y: 1, z: 0 }, time).y > 0.99),
      back: [2, 2.25, 2.5].every((time) => readRig.axis(plan, { x: 0, y: 1, z: 0 }, time).y < -0.99),
      legs: HOOVES.every((hoof) => readRig.effector(plan, hoof, 2.25).y > readRig.link(plan, hoof + (hoof.endsWith("Fore") ? "Humerus" : "Femur"), 2.25).position.y),
      up: stands(plan, HOOVES, 4),
    })],
    ["attend", () => AutoMovieMotionQuadruped.attend({
      ...horseSubject(), start: 0, end: 3, seated: { start: 1, end: 2 },
      attention: { links: ["neck", "head"], target: ATTENDED, start: 0.5, end: 3, ease: 0.5 },
    }), (plan) => ({
      before: stands(plan, HOOVES, 0.5) && readRig.between(readRig.turn(plan, "neck", 0.5), readRig.turn(plan, "neck", 0)) < EXACT,
      faces: [1, 2, 2.4].every((time) => readRig.aside(plan, "head", ATTENDED.transform.position, time) <= ANGLE),
      sits: Math.abs(readRig.effector(plan, "haunches", 2.5).y) <= SITE,
    })],
    ["shake", () => AutoMovieMotionQuadruped.shake({
      ...horseSubject(), window: { links: ["neck"], start: 0, end: 1, rate: 3, amplitude: 9 },
    }), (plan) => ({
      swing: readRig.between(readRig.turn(plan, "neck", 5 / 12), readRig.turn(plan, "neck", 7 / 12)) > 15,
      rest: readRig.between(readRig.turn(plan, "neck", 0), readRig.turn(plan, "neck", 1)) < EXACT,
      hooves: stands(plan, HOOVES, 0.5),
    })],
    ["face", () => AutoMovieMotionQuadruped.face(
      AutoMovieMotionQuadruped.sit({ ...horseSubject(), start: 0, end: 1 }),
      [{ links: ["neck", "head"], target: ATTENDED, start: 0, end: 1, ease: 0.2 }],
    ), (plan) => ({
      faces: readRig.aside(plan, "head", ATTENDED.transform.position, 0.5) <= ANGLE,
      sits: Math.abs(readRig.effector(plan, "haunches", 1).y) <= SITE,
    })],
  ];

  test.each(QUADRUPED_ACTS)("quadruped act %s takes its postures", (name, build, reads): void => {
    kept(name, reads(playMovementRig(build(), HORSE)));
  });

  /** Positioned legged planning publishes the walk's footfalls along the route. */
  test("legged plan compiles the horse walk route", (): void => {
    const horse = horseSubject();
    const moved = playMovement(AutoMovieMotionLegged.plan({
      table: horse.table, body: { withers: 1.6, hip: 0.9, mass: 600 }, trajectory: horseRoute(6),
    }));
    if (!moved.success) assert.fail(JSON.stringify(moved.errors));
    const plan = moved.value.bodies[0];
    assert.ok(plan && plan.end > 0);
    assert.ok(plan.cycles.some(({ name }) => name === "stride"));
  });

  /** Keyed legged poses compile the horse through an authored stand and turn. */
  test("legged pose compiles authored keys on the horse rig", (): void => {
    const movement = AutoMovieMotionLegged.pose({
      ...horseSubject(),
      keys: [
        { time: 0, posture: "stand" },
        { time: 1, posture: "stand", turns: { neck: [0, 12, 0] } },
      ],
    });
    const plan = playMovementRig(movement, HORSE);
    assert.equal(plan.end, 1);
    assert.ok(readRig.near(readRig.degrees(plan, "neck", "y", 0), 0, EXACT));
    assert.ok(readRig.near(readRig.degrees(plan, "neck", "y", 1), 12, EXACT));
    assert.ok(stands(plan, HOOVES, 0.5, 1));
  });

  /** The same key lasts through the hold of an act and leaves with its exit, after any gather. */
  test("keyed postures take their share of an act's hold, after its gather", (): void => {
    const plan = playMovementRig(AutoMovieMotionLegged.keyed(
      phases(),
      [
        { share: 0, posture: "stand", turns: { neck: [0, 15, 0] } },
        { share: 1, posture: "stand", turns: { neck: [0, -15, 0] } },
      ],
      { posture: "stand", shift: { x: 0, y: -0.05, z: 0 } },
    ), HORSE);
    const neck = (time: number): number => readRig.degrees(plan, "neck", "y", time);
    kept("keyed", {
      gather: readRig.near(shifted(plan, 0.25).y, -0.05, SITE),
      first: readRig.near(neck(0.5), 15, EXACT),
      last: readRig.near(neck(1.5), -15, EXACT),
      exit: readRig.near(neck(2), 0, EXACT) && plan.end === 2,
    });
  });

  /** An act places a program of steps on its own clock. */
  test("act plays a program of steps through its entry and ends where they lead", (): void => {
    const plan = playMovementRig(AutoMovieMotionLegged.act(phases(), {
      type: "steps", limbs: HOOVES, lift: 0.06, count: 1, stride: { x: 0, z: 0.25 },
      sequence: [{ limbs: ["leftFore", "rightHind"] }, { limbs: ["rightFore", "leftHind"] }],
    }), HORSE);
    kept("act", {
      diagonals: lifted(plan, 0.125) === "leftFore,rightHind" && lifted(plan, 0.375) === "rightFore,leftHind",
      end: HOOVES.every((hoof) => goes(plan, hoof, { x: 0, y: 0, z: 0.25 }, plan.end)),
    });
  });

  /** A legged imprint declares lasting ground marks from the walk's stances. */
  test("legged imprint compiles a footprint surface from the walk", (): void => {
    const horse = horseSubject();
    const source = AutoMovieMotionLegged.move({ ...horse, trajectory: horseRoute(6) });
    const moved = playMovement(
      AutoMovieMotionLegged.imprint({
        source,
        material: { compliance: 0.004, depth: 0.03, compression: 0.5, repose: 30, spacing: 0.05 },
        contacts: [{
          stance: 0,
          load: 350,
          outline: [
            { x: -0.05, y: 0, z: -0.05 },
            { x: 0.05, y: 0, z: -0.05 },
            { x: 0.05, y: 0, z: 0.05 },
            { x: -0.05, y: 0, z: 0.05 },
          ],
        }],
      }),
      HORSE,
    );
    assert.ok(moved.success, moved.success ? undefined : JSON.stringify(moved.errors));
    assert.ok(moved.value.surface !== undefined);
    const { surface } = moved.value;
    const plan = playMovementRig(source, HORSE);
    const depth = (time: number, aside: number = 0): number => Math.min(...HOOVES.map((hoof) => {
      const { x, z } = readRig.effector(plan, hoof, plan.start);
      return surface.at(time)(x + aside, z).height;
    }));
    // One of the first stances is printed and stays; the ground beside it is level.
    assert.ok(depth(plan.end) < -0.001, `the print is ${depth(plan.end)} m deep`);
    assert.ok(depth(plan.end, 1) > -1e-6, "the ground is pressed beside the horse");
  });

  /** A print lies where its hoof stood, as deep as its load presses, from the touchdown on. */
  test("legged imprint presses each chosen stance at its place, in its depth and from its touchdown", (): void => {
    const horse = horseSubject();
    const source = AutoMovieMotionLegged.move({ ...horse, trajectory: horseRoute(6) });
    const plan = playMovementRig(source, HORSE);
    const stride = plan.cycles.find(({ name }) => name === "stride") as unknown as
      { stances: readonly { start: number; end: number; effector: string }[] };
    const spacing: number = 0.05;
    const compliance: number = 4e-7;
    const outline = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => ({ x: x! * spacing, y: 0, z: z! * spacing }));
    const printed = (presses: readonly (readonly [stance: number, load: number])[]) => playMovement(AutoMovieMotionLegged.imprint({
      source,
      material: { compliance, depth: 0.03, compression: 0.5, repose: 30, spacing },
      contacts: presses.map(([stance, load]) => ({ stance, load, outline })),
    }), HORSE);
    const moved = printed([[5, 350], [8, 175]]);
    if (!moved.success) assert.fail(JSON.stringify(moved.errors));
    const { surface } = moved.value;
    for (const [stance, load] of [[5, 350], [8, 175]] as const) {
      const { start, end, effector } = stride.stances[stance]!;
      const { x, z } = readRig.effector(plan, effector, start);
      // The press stands on the ground's own grid.
      const [i, k] = [Math.round(x / spacing) * spacing, Math.round(z / spacing) * spacing];
      const height = (time: number, aside: number = 0): number => surface!.at(time)(i + aside, k).height;
      const pressed: number = compliance * load / (4 * spacing * spacing);
      assert.ok(Math.abs(height(start - 0.01)) <= 1e-9, `${effector} prints before it lands`);
      for (const time of [(start + end) / 2, plan.end])
        assert.ok(Math.abs(height(time) + pressed) <= 1e-6, `${effector} is ${height(time)} m deep and not ${pressed}`);
      assert.ok(Math.abs(height(plan.end, 0.3)) <= 1e-9, "the ground beside the print is changed");
    }
    assert.equal(printed([[8, 175], [5, 350]]).success, false);
  });
});
