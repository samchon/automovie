import { AutoMovieGeometryQuaternion, AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import { ArchetypeRegistry, SceneBuild } from "@automovie/gallery";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionPerformance,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { AutoMovieMotionHumanObject } from "@automovie/motions";

import { origin, profileEntityLocation } from "../entities/plan";
import { PROFILE_SPECIMENS } from "../profileSpecimens";
import { held, humanPlan, type IProfileHumanPlan, inHand, pose, rigProp, shaft, site, stage, stock, type HumanCases } from "./stage";

/** A hand tool placed at working height so pickUp enters with a working wrist. */
function stagedTrigger(name: string, at: IAutoMovieRigidTransform): IAutoMovieMotionPerformance.IProp {
  const grip: IAutoMovieAffordance = {
    ...site("grip", "bar"), aperture: 0.03, symmetry: "round",
  };
  return rigProp(name, at, [
    grip,
    { ...site("slide", "slider", { x: 0, y: 0.03, z: 0.018 }), travel: 0.002 },
    { ...site("pad", "button", { x: 0, y: 0.03, z: 0.018 }), rides: "slide" },
    site("tip", "socket", { x: 0, y: 0.055, z: 0.14 }),
  ], [shaft(-0.07, 0.07, 0.015)], {
    links: [{ id: "slide", axis: { x: 1, y: 0, z: 0 }, travel: 0.002 }],
  });
}

/** A hand tool whose moving control owns one contact pad. */
function trigger(name: string): IAutoMovieMotionPerformance.IProp {
  return held(name, "right", [
    { ...site("slide", "slider", { x: 0, y: 0.03, z: 0.018 }), travel: 0.002 },
    { ...site("pad", "button", { x: 0, y: 0.03, z: 0.018 }), rides: "slide" },
    site("tip", "socket", { x: 0, y: 0.055, z: 0.14 }),
  ], "a", [{ id: "slide", axis: { x: 1, y: 0, z: 0 }, travel: 0.002 }]);
}

/** Local turns about the vessel axis or the fastener axis. */
function turn(degrees: number, y: number = 0): IAutoMovieRigidTransform {
  return { position: { x: 0, y, z: 0 }, rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(degrees) };
}

export function tools(cases: HumanCases): void {
  const { act }: typeof SceneBuild = SceneBuild;
  const frame: IAutoMovieMotionFrameTargetWorld = { type: "world", transform: pose(-0.18, 1.05, 0.32) };
  stage(cases, act("workHeld", {
    tool: "clamp", side: "right", by: { digit: "index", site: "pad" },
    squeeze: 0.3, dwell: 0.2, release: 0.3,
  }), () => [trigger("clamp")]);
  stage(cases, act("utensilTasksDrill", {
    drill: "drill", side: "right", trigger: "pad", bit: "tip",
    work: { type: "world", transform: pose(-0.18, 1.105, 0.46) },
    ready: origin.position, depth: { x: 0, y: 0, z: 0.012 },
    squeezeSeconds: 0.25, feedSeconds: 0.375, withdrawSeconds: 0.25, releaseSeconds: 0.125,
  }), () => [stagedTrigger("drill", frame.transform)], [
    act("pickUp", { prop: "drill", handle: "grip", hand: "right", lift: 0, reach: 0.45 }),
  ]);
  stage(cases, act("snip", {
    scissors: "scissors", side: "right", thumbRing: "thumbRing",
    openSeconds: 0.25, dwellSeconds: 0.125, closeSeconds: 0.375,
  }), () => [inHand("scissors", "createScissors", "fingerRing")]);
  stage(cases, act("pinchChopsticks", {
    chopsticks: "sticks", side: "right", indexSite: "index",
    pinchSeconds: 0.25, dwellSeconds: 0.25, openSeconds: 0.375,
  }), () => [inHand("sticks", "createChopsticks", "grip")]);
  cases.set("cutWithKnifeAndFork", {
    motions: ["pickUp", "cutWithKnifeAndFork"],
    actionCount: 3,
    prepare: () => tableSetting().prepare(),
    perform: () => tableSetting().perform!(),
  });
  stage(cases, act("chopOnBoard", {
    knife: "knife", side: "right", board: frame, height: 0.025, count: 1,
    pace: { raise: 0.4, cut: 0.35, lift: 0.35 },
  }), () => [inHand("knife", "createTableKnife", "grip", "right", knifeInputs)]);

  stage(cases, act("takeMedicine", {
    cup: "cup", side: "right", gap: 0.004, tipDegrees: 20,
    pace: { raise: 1, tip: 0.45, drink: 0.4, lower: 1 },
  }), () => [inHand("cup", "createDrinkware", "body", "right", PROFILE_SPECIMENS.cup)]);
  const mouthpiece: IAutoMovieAffordance = site("mouthpiece", "socket", { x: 0, y: 0.03, z: -0.04 });
  // Out of the inhaler toward the face, with its canister up.
  const outward = AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(-90);
  stage(cases, act("useInhaler", {
    inhaler: "inhaler", side: "right", gap: 0, press: { type: "pose", digit: "index", flexion: [8, 4, 2] },
    pace: { raise: 1, press: 0.25, release: 0.25, breathe: 0.5, lower: 1 },
  }), () => [held("inhaler", "right", [{ ...mouthpiece, frame: { ...mouthpiece.frame, rotation: outward } }])]);
  const closure = {
    side: "right", steady: "left", frame, loosened: turn(35), lifted: turn(35, 0.065),
    turnSeconds: 0.65, liftSeconds: 0.5,
  } as const;
  stage(cases, act("openJar", { jar: "jar", lid: "lid", ...closure }),
    () => [held("lid", "right"), inHand("jar", "createDrinkware", "body", "left", PROFILE_SPECIMENS.glass)]);
  stage(cases, act("openBottle", { bottle: "bottle", cap: "cap", ...closure }),
    () => [held("cap", "right"), inHand("bottle", "createDrinkware", "body", "left", PROFILE_SPECIMENS.waterBottle)]);
  stage(cases, act("wrenchTurn", {
    wrench: "wrench", side: "right", frame, via: turn(10), turned: turn(20),
    firstSeconds: 0.4, finishSeconds: 0.4,
  }), () => [inHand("wrench", "createLugWrench", "grip", "right", PROFILE_SPECIMENS.lugWrench)]);
  const floor = {
    frame: { type: "world", transform: pose(-0.12, 1.02, 0.36) }, ready: origin,
    far: pose(0, 0, 0.05), recovered: origin, strokeSeconds: 0.65, recoverSeconds: 0.65,
  } as const;
  stage(cases, act("vacuum", { ...floor, tool: "vacuum", side: "right", grip: "grip" }), () => [
    rigProp("vacuum", floor.frame.transform, [
      { ...site("grip", "bar"), aperture: 0.03, symmetry: "round" },
      site("head", "surface", { x: 0, y: -1.02, z: 0.39 }),
    ], [shaft(-0.07, 0.07, 0.015)]),
  ], [act("pickUp", { prop: "vacuum", handle: "grip", hand: "right", lift: 0, reach: 0.45 })]);
  const broomAt = {
    position: { x: -0.44, y: 0.08, z: 0.36 },
    rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(-18),
  };
  const sweep: IAutoMovieMotionFrameTargetWorld = { type: "world", transform: origin };
  stage(cases, act("sweep", {
    ...floor,
    frame: sweep,
    ready: broomAt,
    far: { ...broomAt, position: { ...broomAt.position, x: broomAt.position.x + 0.03 } },
    recovered: broomAt,
    tool: "broom",
    leftGrip: "upperGrip",
    rightGrip: "lowerGrip",
  }), () => [stock("broom", "createBroom", broomAt, {
    length: 1.9,
    width: 0.28,
    shaftDiameter: 0.024,
    upperGripHeight: 1.4086,
    lowerGripHeight: 1.0446,
    mass: 0.65,
  })], [
    act("pickUp", { prop: "broom", hand: "left", handle: "upperGrip", lift: 0, reach: 0.45 }),
    act("pickUp", { prop: "broom", hand: "right", handle: "lowerGrip", lift: 0, reach: 0.45 }),
  ]);
}

const knifeInputs = { gripDiameter: 0.0095 };

/** Resolve the cut and the held knife from the same model during preparation. */
function tableSetting(): IProfileHumanPlan {
  const { act } = SceneBuild;
  // The stock blade extends along +Y with its cutting edge on +Z.
  // Point the tip forward and the edge down through the stroke.
  const knifeAt = {
    position: { x: -0.18, y: 1.05, z: 0.24 },
    rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(90),
  };
  const knifeModel = ArchetypeRegistry.build("createTableKnife", knifeInputs);
  const bladeFace = AutoMovieGeometryRigidTransform.preparePoint(knifeAt)(
    knifeModel.affordance("face").frame.translation,
  );
  const cut = act("cutWithKnifeAndFork", {
    knife: "knife", knifeSide: "right", blade: "face", fork: "fork", forkSide: "left",
    course: {
      type: "world",
      transform: { position: bladeFace, rotation: origin.rotation },
    },
    path: { type: "polyline", points: [origin.position, { x: 0, y: -0.008, z: 0.035 }] },
    seconds: 0.625,
  });
  const props = [
    AutoMovieMotionHumanObject.prop({ id: "knife", location: profileEntityLocation, subject: knifeModel.declaration, frame: knifeAt }),
    stock("fork", "createFork", pose(0.18, 1.05, 0.24), { blade: 0.045, bladeWidth: 0.025, gripDiameter: 0.0095 }),
  ];
  return humanPlan([SceneBuild.person("a", "m1", 0, 0, 0, [
    act("pickUp", { prop: "fork", handle: "grip", hand: "left", lift: 0, reach: 0.45 }),
    act("pickUp", { prop: "knife", handle: "grip", hand: "right", lift: 0, reach: 0.45 }),
    cut,
  ])], props);
}
