import { AutoMovieGeometryQuaternion, AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import { ArchetypeRegistry, SceneBuild } from "@automovie/gallery";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionPerformance,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { AutoMovieMotionHumanObject } from "@automovie/motions";

import { origin, profileEntityLocation } from "../profile-entities/plan";
import { held, humanPlan, type IProfileHumanPlan, inHand, modelSolids, pose, rigProp, shaft, site, stage, stock, type HumanCases } from "./stage";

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

/** Keep the factory's shaft and bristles, with one grip at each hand's height. */
function broom(frame: IAutoMovieRigidTransform): IAutoMovieMotionPerformance.IProp {
  const model = ArchetypeRegistry.build("createBroom", {
    length: 1.38,
    width: 0.28,
    shaftDiameter: 0.024,
    mass: 0.65,
  });
  const shaftSite = model.affordances.find(({ id }) => id === "shaft");
  const shapes = modelSolids(model.declaration);
  if (!shaftSite || !shapes.length) throw new Error("The broom needs its shaft and physical geometry");
  const grips: IAutoMovieAffordance[] = [1.17, 0.93].map((y, i) => ({
    ...shaftSite, id: i === 0 ? "upper" : "lower", grip: "power", length: 0.12,
    frame: { ...shaftSite.frame, translation: { x: 0, y, z: 0 } },
  }));
  return rigProp("broom", frame, [...model.affordances, ...grips], shapes);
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
    act("pickUp", { prop: "drill", handle: "grip", hand: "right", lift: 0, reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("right") }),
  ]);
  stage(cases, act("snip", {
    scissors: "scissors", side: "right", thumbRing: "thumbRing",
    openSeconds: 0.25, dwellSeconds: 0.125, closeSeconds: 0.375,
  }), () => [inHand("scissors", "createScissors", "fingerRing")]);
  stage(cases, act("pinchChopsticks", {
    chopsticks: "sticks", side: "right", indexSite: "indexPad",
    pinchSeconds: 0.25, dwellSeconds: 0.25, openSeconds: 0.375,
  }), () => {
    const model = ArchetypeRegistry.build("createChopsticks", { id: "sticks" });
    const grip: IAutoMovieAffordance = model.affordance("grip");
    const declaration = {
      ...model.declaration,
      id: "sticks",
      sites: [
        ...(model.declaration.sites ?? []),
        {
          id: "indexPad",
          kind: "surface" as const,
          at: { part: null, offset: grip.frame.translation },
          rides: "pinch",
        },
      ],
    };
    return [{
      ...AutoMovieMotionHumanObject.prop({
        id: "sticks",
        location: profileEntityLocation,
        subject: declaration,
        frame: origin,
      }),
      held: { subject: "a", side: "right", site: "grip" },
    }];
  });
  cases.set("cutWithKnifeAndFork", {
    motions: ["pickUp", "cutWithKnifeAndFork"],
    actionCount: 3,
    prepare: () => tableSetting().prepare(),
    perform: () => tableSetting().perform!(),
  });
  stage(cases, act("chopOnBoard", {
    knife: "knife", side: "right", board: frame,
    raised: pose(0, 0.025, 0), cut: pose(0, 0, 0.02), clear: pose(0, 0.025, 0.02),
    raiseSeconds: 0.4, cutSeconds: 0.35, liftSeconds: 0.35,
  }), () => [inHand("knife", "createTableKnife", "grip", "right", knifeInputs)]);

  const mouth: IAutoMovieMotionFrameTargetWorld = { type: "world", transform: pose(0, 1.55, 0.13) };
  stage(cases, act("takeMedicine", {
    cup: "cup", side: "right", mouth, atLips: pose(0, -0.06, 0.04),
    tipped: { position: { x: 0, y: -0.045, z: 0.065 }, rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(20) },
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
    far: pose(0, 0, 0.05), recovered: origin, strokeSeconds: 0.65, recoverSeconds: 0.65,
  } as const;
  stage(cases, act("vacuum", { ...floor, tool: "vacuum", side: "right", grip: "grip" }), () => [
    rigProp("vacuum", floor.frame.transform, [
      { ...site("grip", "bar"), aperture: 0.03, symmetry: "round" },
      site("head", "surface", { x: 0, y: -1.02, z: 0.39 }),
    ], [shaft(-0.07, 0.07, 0.015)]),
  ], [act("pickUp", { prop: "vacuum", handle: "grip", hand: "right", lift: 0, reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("right") })]);
  const sweep: IAutoMovieMotionFrameTargetWorld = { type: "world", transform: pose(0, 0, 0.3) };
  stage(cases, act("sweep", {
    ...floor, frame: sweep, far: pose(0, 0, 0.03), tool: "broom", leftGrip: "upper", rightGrip: "lower",
  }), () => [broom(sweep.transform)], [
    act("pickUp", { prop: "broom", hand: "left", handle: "upper", lift: 0, reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("left") }),
    act("pickUp", { prop: "broom", hand: "right", handle: "lower", lift: 0, reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("right") }),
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
    act("pickUp", { prop: "fork", handle: "grip", hand: "left", lift: 0, reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("left") }),
    act("pickUp", { prop: "knife", handle: "grip", hand: "right", lift: 0, reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("right") }),
    cut,
  ])], props);
}
