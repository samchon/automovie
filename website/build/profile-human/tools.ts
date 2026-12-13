import { AutoMovieEngineQuaternion } from "@automovie/engine";
import { SceneBuild } from "@automovie/gallery";
import type {
  IAutoMovieAffordance, IAutoMovieMotionFrameTargetWorld, IAutoMovieMotionHumanProp, IAutoMovieRigidTransform,
} from "@automovie/interface";
import { AutoMovieMotionHumanObject } from "@automovie/motions";

import { origin } from "../profile-entities/plan";
import { held, inHand, pose, site, stage, stock, type HumanCases } from "./stage";

/** A hand tool whose moving control owns one contact pad. */
function trigger(name: string): IAutoMovieMotionHumanProp {
  return held(name, "right", [
    { ...site("slide", "slider", { x: 0, y: 0.03, z: 0.018 }), travel: 0.002 },
    { ...site("pad", "button", { x: 0, y: 0.03, z: 0.018 }), rides: "slide" },
    site("tip", "socket", { x: 0, y: 0.055, z: 0.14 }),
  ]);
}

/** Keep the factory's shaft and bristles, with one grip at each hand's height. */
function broom(frame: IAutoMovieRigidTransform): IAutoMovieMotionHumanProp {
  const model: IAutoMovieMotionHumanProp = stock("broom", "createBroom", frame);
  const shaft = model.affordances?.find(({ id }) => id === "shaft");
  if (!shaft || !model.shapes) throw new Error("The broom needs its shaft and physical geometry");
  const grips: IAutoMovieAffordance[] = [1.17, 0.93].map((y, i) => ({
    ...shaft, id: i === 0 ? "upper" : "lower", grip: "power", length: 0.12,
    frame: { ...shaft.frame, translation: { x: 0, y, z: 0 } },
  }));
  return AutoMovieMotionHumanObject.prop("broom", {
    affordances: [...model.affordances!, ...grips], shapes: () => [...model.shapes!],
  }, frame);
}

/** Local turns about the vessel axis or the fastener axis. */
function turn(degrees: number, y: number = 0): IAutoMovieRigidTransform {
  return { position: { x: 0, y, z: 0 }, rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(degrees) };
}

export function tools(cases: HumanCases): void {
  const { act }: typeof SceneBuild = SceneBuild;
  const frame: IAutoMovieMotionFrameTargetWorld = { type: "world", transform: pose(-0.18, 1.05, 0.32) };
  stage(cases, act("workHeld", {
    tool: "clamp", side: "right", by: { digit: "index", site: "pad" },
    squeeze: 0.3, dwell: 0.2, release: 0.3,
  }), () => [trigger("clamp")]);
  stage(cases, act("utensilTasksDrill", {
    drill: "drill", side: "right", trigger: "pad", bit: "tip", work: frame,
    ready: origin.position, depth: { x: 0, y: 0, z: 0.012 },
    squeezeSeconds: 0.25, feedSeconds: 0.375, withdrawSeconds: 0.25, releaseSeconds: 0.125,
  }), () => [trigger("drill")]);
  stage(cases, act("snip", {
    scissors: "scissors", side: "right", thumbRing: "thumbRing",
    openSeconds: 0.25, dwellSeconds: 0.125, closeSeconds: 0.375,
  }), () => [inHand("scissors", "createScissors", "fingerRing")]);
  stage(cases, act("pinchChopsticks", {
    chopsticks: "sticks", side: "right", indexSite: "indexPad",
    pinchSeconds: 0.25, dwellSeconds: 0.25, openSeconds: 0.375,
  }), () => {
    const sticks: IAutoMovieMotionHumanProp = inHand("sticks", "createChopsticks", "grip");
    const contacts: readonly IAutoMovieAffordance[] = sticks.affordances!;
    const grip: IAutoMovieAffordance = contacts.find((a) => a.id === "grip")!;
    return [{
      ...sticks,
      affordances: [...contacts, { ...site("indexPad", "surface", grip.frame.translation), rides: "pinch" }],
    }];
  });
  stage(cases, act("cutWithKnifeAndFork", {
    knife: "knife", knifeSide: "right", blade: "face", fork: "fork", forkSide: "left",
    course: frame, path: { type: "polyline", points: [origin.position, { x: 0, y: -0.008, z: 0.035 }] },
    seconds: 0.625,
  }), () => [inHand("knife", "createTableKnife", "grip"), inHand("fork", "createFork", "grip", "left")]);
  stage(cases, act("chopOnBoard", {
    knife: "knife", side: "right", board: frame,
    raised: pose(0, 0.025, 0), cut: pose(0, 0, 0.02), clear: pose(0, 0.025, 0.02),
    raiseSeconds: 0.4, cutSeconds: 0.35, liftSeconds: 0.35,
  }), () => [inHand("knife", "createTableKnife", "grip")]);

  const mouth: IAutoMovieMotionFrameTargetWorld = { type: "world", transform: pose(0, 1.55, 0.13) };
  stage(cases, act("takeMedicine", {
    cup: "cup", side: "right", mouth, atLips: pose(0, -0.06, 0.04),
    tipped: { position: { x: 0, y: -0.045, z: 0.065 }, rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(20) },
    lowered: pose(-0.15, -0.35, 0.2), raiseSeconds: 1, tipSeconds: 0.45, dwellSeconds: 0.4, lowerSeconds: 1,
  }), () => [inHand("cup", "createDrinkware", "body", "right", { kind: "cup" })]);
  stage(cases, act("useInhaler", {
    inhaler: "inhaler", side: "right", mouth, sealed: pose(0, -0.03, 0.04),
    lowered: pose(-0.15, -0.35, 0.2), press: { type: "pose", digit: "index", flexion: [8, 4, 2] },
    raiseSeconds: 1, pressSeconds: 0.25, releaseSeconds: 0.25, lowerSeconds: 1,
  }), () => [held("inhaler", "right", [site("mouthpiece", "socket", { x: 0, y: 0.03, z: -0.04 })])]);
  const closure = {
    side: "right", steady: "left", frame, loosened: turn(35), lifted: turn(35, 0.065),
    turnSeconds: 0.65, liftSeconds: 0.5,
  } as const;
  stage(cases, act("openJar", { jar: "jar", lid: "lid", ...closure }),
    () => [held("lid", "right"), inHand("jar", "createDrinkware", "body", "left", { kind: "glass" })]);
  stage(cases, act("openBottle", { bottle: "bottle", cap: "cap", ...closure }),
    () => [held("cap", "right"), inHand("bottle", "createDrinkware", "body", "left", { kind: "waterBottle" })]);
  stage(cases, act("wrenchTurn", {
    wrench: "wrench", side: "right", frame, via: turn(10), turned: turn(20),
    firstSeconds: 0.4, finishSeconds: 0.4,
  }), () => [inHand("wrench", "createLugWrench", "grip")]);
  const floor = {
    frame: { type: "world", transform: pose(-0.12, 1.02, 0.36) }, ready: origin,
    far: pose(0, 0, 0.12), recovered: origin, strokeSeconds: 0.65, recoverSeconds: 0.65,
  } as const;
  stage(cases, act("vacuum", { ...floor, tool: "vacuum", side: "right", grip: "grip" }),
    () => [held("vacuum", "right", [site("head", "surface", { x: 0, y: -1.02, z: 0.39 })])]);
  const sweep: IAutoMovieMotionFrameTargetWorld = { type: "world", transform: pose(0, 0, 0.36) };
  stage(cases, act("sweep", { ...floor, frame: sweep, tool: "broom", leftGrip: "upper", rightGrip: "lower" }),
    () => [broom(sweep.transform)], [
      act("pickUp", { prop: "broom", hand: "left", handle: "upper", lift: 0 }),
      act("pickUp", { prop: "broom", hand: "right", handle: "lower", lift: 0 }),
    ]);
}
