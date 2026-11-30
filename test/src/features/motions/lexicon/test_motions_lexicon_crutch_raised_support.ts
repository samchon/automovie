import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCrutchWalk,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanGait,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { carryCrutchHands } from "../../../../../packages/motions/src/lexicon/internal/carryCrutchHands";
import { crutchWalkCourse } from "../../../../../packages/motions/src/lexicon/internal/crutchWalkCourse";
import { HumanFoot } from "../../../../../packages/motions/src/posture/internal/HumanFoot";
import { poseBones } from "../../../../../packages/motions/src/posture/internal/poseBones";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/** An upright crutch's rotation. */
const UPRIGHT: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/** A raised, level floor in world metres. */
const HEIGHT: number = 0.4;

/** The crutch is staged from a modeled origin 5 cm above its tip. */
const TIP: IAutoMovieVector3 = { x: 0, y: -0.05, z: 0 };

/** A short, straight crutch advance. */
const WALK: IAutoMovieMotionHumanCrutchWalk = {
  left: "left-crutch",
  right: "right-crutch",
  pattern: "swingTo",
  stations: [{ x: 0, z: 0.16, seconds: 0.6 }],
};

/** An offset grip traces an arc during the turn. */
const GRIP: IAutoMovieVector3 = { x: 0.1, y: 0.79, z: 0 };

/** A named crutch site in its modeled frame. */
function site(
  id: "grip" | "tip",
  kind: "handle" | "surface",
  translation: IAutoMovieVector3,
): IAutoMovieAffordance {
  return {
    id,
    kind,
    frame: {
      translation,
      rotation: UPRIGHT,
      scale: { x: 1, y: 1, z: 1 },
    },
    extent: null,
  };
}

/**
 * A crutch walk compares the named tips with the floor of its entering body.
 *
 * Scenarios:
 *
 * 1. Admit a named tip on the raised sole's plane and refuse a hovering tip. The
 *    authored landing preserves the toe joint's offset above that plane.
 * 2. At mid-advance the moving grip clears the floor and turns off its support
 *    chord. Carry the same hand and elbow to the displayed grip.
 * 3. Preserve the declared or default station pivot on the raised floor.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines support admission at the entering body's floor and the displayed prop pivot from staged or supplied origin.
 * @evidence contracts/development/testing.md#behavioral-verification Admits and refuses staged sites at the stored stance's sole height, places a toe target at the next station, samples the published crutch track and carries one hand and elbow by the prepared grip offset.
 * @evidence contracts/development/testing.md#independent-expectations The fixture's 0.4 m floor and 0.16 m station displacement fix the landing. A quarter-turn sends local +X to world -Z at mid-advance, with 4 cm of lift before the tip plants again.
 */
export async function test_motions_lexicon_crutch_raised_support(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const entry: IAutoMovieMotionHumanEntryState = motionActionContext(
    body,
    WALK,
    { at: { x: 0, y: HEIGHT, z: 0 } },
  ).entry;
  const ground: number = HumanFoot.point(
    body,
    "right",
    "sole",
    entry.feet.right,
  ).y;
  const toe: IAutoMovieVector3 = poseBones(body, entry.pose).get(
    "rightToes",
  )!.worldPosition;
  const initial: IAutoMovieVector3 = crutchWalkCourse.footOnFloor(toe, ground);
  const landed: IAutoMovieVector3 = crutchWalkCourse.stationed(
    { position: initial, rotation: UPRIGHT },
    { x: 0, y: HEIGHT, z: 0 },
    WALK.stations[0],
  ).position;
  TestValidator.predicate(
    "the toe target moves 16 cm forward while its sole stays on the raised floor",
    nclose(ground, HEIGHT, HumanFoot.BEARING) &&
      vclose(landed, { ...toe, z: toe.z + 0.16 }, 1e-12) &&
      crutchWalkCourse.footOnFloor(toe, 0).y === 0,
  );

  const start: IAutoMovieRigidTransform = {
    position: { x: 0.32, y: HEIGHT - TIP.y, z: 0.19 },
    rotation: UPRIGHT,
  };
  const affordances: readonly IAutoMovieAffordance[] = [
    site("grip", "handle", GRIP),
    site("tip", "surface", TIP),
  ];
  const sites: crutchWalkCourse.ISites = crutchWalkCourse.stagedSites(
    "left",
    WALK.left,
    start,
    affordances,
    ground,
  );
  TestValidator.predicate(
    "the named grip and tip are admitted on the raised plane",
    vclose(sites.grip, GRIP, 0) && vclose(sites.tip, TIP, 0),
  );
  let refused: boolean = false;
  try {
    crutchWalkCourse.stagedSites(
      "right",
      WALK.right,
      { ...start, position: { ...start.position, y: start.position.y + 0.03 } },
      affordances,
      ground,
    );
  } catch (error: unknown) {
    refused =
      error instanceof AutoMovieMotionHumanRefusal &&
      error.kind === "affordance" &&
      error.axis === "right";
  }
  TestValidator.predicate(
    "a tip 3 cm above the raised plane is refused",
    refused,
  );

  scenarioRaisedGrip(entry.posture, start, sites);
  scenarioRaisedSupportPivot();
}

/* Check the hand against the crutch's rotated, lifted grip. */
function scenarioRaisedGrip(
  entry: IAutoMovieMotionHumanPosture,
  start: IAutoMovieRigidTransform,
  sites: crutchWalkCourse.ISites,
): void {
  const turning: IAutoMovieMotionHumanCrutchWalk = {
    ...WALK,
    stations: [{ ...WALK.stations[0]!, turn: 180 }],
  };
  const moves: crutchWalkCourse.IAdvance[] = crutchWalkCourse.advances(
    start,
    turning,
    crutchWalkCourse.clock(turning),
    sites.tip,
  );
  const offset: ReturnType<typeof crutchWalkCourse.prepareGripOffset> =
    crutchWalkCourse.prepareGripOffset(moves, sites.grip);
  const track: ReturnType<typeof AutoMovieMotionHumanGait.crutchWalk.track> =
    AutoMovieMotionHumanGait.crutchWalk.track(
      start,
      turning,
      "left",
      0,
      sites.tip,
    );
  const left: IAutoMovieVector3 = { x: 0.32, y: 1.24, z: 0.27 };
  const bend: IAutoMovieVector3 = { x: 0.32, y: 1.09, z: -0.03 };
  const right: IAutoMovieVector3 = { x: -0.32, y: 1.24, z: 0.27 };
  const rightBend: IAutoMovieVector3 = { x: -0.32, y: 1.09, z: -0.03 };
  const posture: IAutoMovieMotionHumanPosture = {
    ...entry,
    limbs: {
      ...entry.limbs,
      leftArm: { point: left, bend },
      rightArm: { point: right, bend: rightBend },
    },
  };
  const still: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  function carry(seconds: number): IAutoMovieMotionHumanPosture {
    return carryCrutchHands(
      posture,
      (side: AutoMovieHumanSide): IAutoMovieVector3 =>
        side === "left" ? offset(seconds) : still,
    );
  }
  const mid: IAutoMovieMotionHumanPosture = carry(0.25);
  const frame: IAutoMovieRigidTransform = track(0.25);
  TestValidator.predicate(
    "the left wrist and elbow follow the lifted, turning grip",
    vclose(frame.position, { x: 0.32, y: 0.49, z: 0.27 }, 1e-12) &&
      vclose(mid.limbs.leftArm!.point, { x: 0.32, y: 1.28, z: 0.17 }, 1e-12) &&
      vclose(mid.limbs.leftArm!.bend!, { x: 0.32, y: 1.13, z: -0.13 }, 1e-12) &&
      vclose(mid.limbs.rightArm!.point, right, 0) &&
      vclose(mid.limbs.rightArm!.bend, rightBend, 0),
  );
  TestValidator.predicate(
    "the prepared correction is zero at both plants",
    carry(moves[0]!.to) === posture && carry(moves[0]!.from) === posture,
  );
}

/**
 * The default station pivot preserves the staged tip's full world point.
 *
 * Scenarios:
 *
 * 1. With a tip-rooted crutch on a raised floor, use its nonzero world height.
 * 2. An explicit entry-station origin overrides that tip.
 * 3. At a half-turn plus 16 cm of travel, a root 10 cm to one side of its tip ends
 *    10 cm to the other side while the displayed tip travels straight.
 */
function scenarioRaisedSupportPivot(): void {
  const staged: IAutoMovieRigidTransform = {
    position: { x: 0.32, y: HEIGHT, z: 0.19 },
    rotation: UPRIGHT,
  };
  const origin: IAutoMovieVector3 = { x: 1, y: 2, z: 3 };
  TestValidator.predicate(
    "the staged tip is the default pivot",
    vclose(crutchWalkCourse.pivot(staged, WALK), staged.position, 0),
  );
  TestValidator.predicate(
    "an authored origin overrides the default pivot",
    vclose(crutchWalkCourse.pivot(staged, { ...WALK, origin }), origin, 0),
  );
  const offset: IAutoMovieVector3 = { ...TIP, x: 0.1 };
  const modeled: IAutoMovieRigidTransform = {
    ...staged,
    position: { ...staged.position, y: HEIGHT - TIP.y },
  };
  const read: ReturnType<typeof AutoMovieMotionHumanGait.crutchWalk.track> =
    AutoMovieMotionHumanGait.crutchWalk.track(
      modeled,
      { ...WALK, stations: [{ ...WALK.stations[0]!, turn: 180 }] },
      "left",
      0,
      offset,
    );
  const landed: IAutoMovieRigidTransform = read(3);
  TestValidator.predicate(
    "the offset tip is the pivot of the displayed prop",
    vclose(landed.position, { x: 0.52, y: 0.45, z: 0.35 }, 1e-12) &&
      vclose(read(0).position, modeled.position, 0) &&
      vclose(read(3).position, landed.position, 0),
  );
}
