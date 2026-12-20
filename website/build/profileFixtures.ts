import { AutoMovieGeometrySpace } from "@automovie/geometry";
import { ArchetypeRegistry, type IPlaygroundComposition, SceneBuild } from "@automovie/gallery";
import type { IAutoMovieMotionFrameTargetWorld, IAutoMovieMotionTarget } from "@automovie/interface";

import { MOTION_SOLO_TRIALS } from "../src/motions/MOTION_SOLO_TRIALS";
import { profileLoadFixtures } from "./profileLoadFixtures";

const { act, person, mutual, object, seat }: typeof SceneBuild = SceneBuild;

/** Exercise public inputs that need a specific entry pose, prop or partner. */
export function profileFixtures(): Map<string, IPlaygroundComposition> {
  const fixtures: Map<string, IPlaygroundComposition> = profileLoadFixtures();
  function solo(action: SceneBuild.Action, ...entry: SceneBuild.Action[]): void {
    fixtures.set(action.name, {
      version: 3,
      seed: action.name,
      performers: [person("a", "m1", 0, 0, 0, [...entry, action])],
      mutuals: [],
    });
  }
  // Expression, ritual and expressive template tests use these standing inputs.
  solo(act("laugh"));
  solo(act("cry"));
  solo(act("painClutch", { site: "head" }));
  solo(act("vocalize", { kind: "shout" }));
  solo(act("signOfCross"));
  solo(act("genuflect"));
  solo(act("mountainPose", { sway: 0 }));
  solo(act("fingerspell", {
    side: "left",
    approach: 0.25,
    letters: [
      { duration: 0.125, digits: [{ type: "pose", digit: "middle", flexion: [4, 2, 1] }] },
      { duration: 0.25, digits: [{ type: "pose", digit: "middle", flexion: [8, 4, 2] }] },
    ],
    recover: 0.375,
  }));
  solo(act("rockPaperScissors", {
    side: "left", sign: "rock", beat: 0.2, hold: 0.3, flexion: 75, pump: 15,
  }));

  // The everyday capture cases enter from standing or an occupied chair.
  solo(act("takeAKnee"));
  solo(act("squatSit"));
  solo(act("shiftStandingWeight", { by: 0.05, hold: 0.6, returnDuration: 0.8 }));
  solo(act("pointAt", {
    side: "right",
    target: {
      type: "world",
      transform: { position: { x: 0.2, y: 1.3, z: 1 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    },
    approach: 0.75,
    recovery: 0.75,
  }));
  solo(act("crawlDown", { toPalms: 1, settle: 1 }));
  solo(act("jumpingJump", { to: SceneBuild.to(0, 1) }));
  solo(act("stagger", { speed: 0.8 }));
  solo(act("reactToCue", {
    target: { kind: "point", frame: "world", at: { x: 0, y: 1.5, z: 3 } },
    reaction: "cheer",
  }));
  solo(act("mimeWall", {
    side: "right",
    wall: {
      type: "world",
      transform: {
        position: { x: -0.2, y: 1.15, z: 0.45 },
        rotation: { x: -Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
      },
    },
    approach: 0.75, hold: 0.5, recover: 0.75,
  }));
  // Pass the authored mesh to the motion so preparation includes routing.
  const { to }: typeof SceneBuild = SceneBuild;
  solo(act("navigate", {
    mesh: {
      area: {
        outer: AutoMovieGeometrySpace.footprintRing([to(-4, -2), to(4, -2), to(4, 8), to(-4, 8)]),
        holes: [],
      },
      obstacles: [{ footprint: [to(-1, 2), to(1, 2), to(1, 4), to(-1, 4)] }],
      radius: 0.5,
      height: 2,
    },
    from: to(0, 0), to: to(0, 6), wait: 0.4, seconds: 10, hold: 0.2,
  }));
  function floor(x: number, z: number): IAutoMovieMotionFrameTargetWorld {
    return { type: "world", transform: { position: to(x, z), rotation: { x: 0, y: 0, z: 0, w: 1 } } };
  }
  solo(act("routeWithStop", {
    stop: floor(0, 2), target: floor(2, 2), arrivalFacing: "path", firstSeconds: 8, secondSeconds: 5,
  }));
  // Replay each entry without the site's opening stand.
  for (const name of ["land", "seatedFold", "hurdlerStretch", "pnfHamstring", "floating", "treadWater"]) {
    const actions: readonly IPlaygroundComposition.IAction[] = MOTION_SOLO_TRIALS.get(name)!;
    fixtures.set(name, {
      version: 3, seed: name,
      performers: [{ ...person("a", "m1", 0, 0, 0, []), actions: [...actions] }],
      mutuals: [],
    });
  }
  for (const action of [
    act("goalkeeperDiveRight", {
      feet: "both", push: 0.21, velocity: { x: 2.65, y: 1.36, z: -0.1 }, friction: 0.55, settle: 0.62,
    }),
    act("goalkeeperDiveLeft", {
      feet: "both", push: 0.2, velocity: { x: -2.35, y: 1.2, z: -0.14 }, friction: 0.55, settle: 0.62,
    }),
  ])
    fixtures.set(action.name, {
      version: 3, seed: action.name, performers: [person("a", "m1", 0, 0, 180, [action])], mutuals: [],
    });
  fixtures.set("crouchWalk", {
    version: 3, seed: "crouchWalk",
    performers: [person("a", "f2", 1, -2.5, 0, [
      act("crouchWalk", { target: floor(0.8, -0.6), pelvis: -0.05, seconds: 4 }),
    ])],
    mutuals: [],
  });
  // Follow the swimming scene's opening action to establish immersion.
  function enterPool(water: number): SceneBuild.Action {
    return act("swim", { kind: "treadWater", count: 2, water });
  }
  solo(act("surfaceInPlace", { kind: "float", water: 1.1, cycles: 2 }), enterPool(1.1));
  solo(act("butterfly", { cycles: 2, water: 0.8 }), enterPool(0.8));
  solo(act("immersed", { duration: 0.83, water: { surface: 1.2, density: 1500 } }), enterPool(1.2));
  solo(act("turnOver", { to: "supine" }), act("lieDown", { kind: "prone", hold: 0.25 }));
  solo(act("logRoll", { type: "halfTurns", halfTurns: 2, toward: "left" }),
    act("lieDown", { kind: "prone", hold: 0.25 }));
  const sit: SceneBuild.Action = act("seatedTransitionsSit", { seat: seat("chair") });
  const slumpSit: SceneBuild.Action = act("seatedTransitionsSit", { seat: seat("chair"), back: "slump" });
  for (const [entry, action] of [
    [sit, sit],
    [sit, act("shift", { by: 0.08, side: "left" })],
    [sit, act("rise", { seatOff: 0.9, standing: 2.15, seconds: 2.5 })],
    [slumpSit, act("crossAnkleOverKnee", { side: "right", hold: 1.5 })],
    [sit, act("seatedHeelBounce", { side: "left", count: 4, cadence: 3, amplitude: 0.03 })],
  ] as const)
    fixtures.set(action.name, {
      version: 3, seed: action.name,
      performers: [person("a", "m2", 0, 0.3, 0, action === sit ? [sit] : [entry, action])],
      objects: [object("chair", "createSeat", "office", 0, 0)],
      mutuals: [],
    });

  // Match the two-person capture and the social template tests.
  fixtures.set("follow", {
    version: 3, seed: "follow",
    performers: [
      person("b", "m1", 0, 2, 0, [act("walk", { to: to(0, 4) })]),
      person("a", "m1", 0, 0, 0, [act("follow", { target: SceneBuild.at("b", "upperBack") })]),
    ],
    mutuals: [],
  });
  fixtures.set("whisper", {
    version: 3, seed: "whisper",
    performers: [
      person("a", "m1", 0, 0, 0, [act("whisper", { partner: "b" })]),
      person("b", "m1", 0, 0.45, 90, [act("stand", { hold: 6 })]),
    ],
    mutuals: [],
  });
  fixtures.set("kiss", {
    version: 3, seed: "kiss",
    performers: [
      person("a", "m1", 0, 0, 0, [act("kiss", { partner: "b", region: "cheekLeft" })]),
      person("b", "m1", 0, 0.45, 180, [act("stand", { hold: 6 })]),
    ],
    mutuals: [],
  });
  for (const pair of [
    mutual({ name: "hug", cast: { one: "a", other: "b" }, params: {} }),
    mutual({ name: "fistBump", cast: { one: "a", other: "b" }, params: { window: { start: 1, end: 1.5 } } }),
  ])
    fixtures.set("mutual:" + pair.name, {
      version: 3, seed: pair.name,
      performers: [
        person("a", "m1", 0, 0, 0, [act("stand", { hold: 0.5 })]),
        person("b", "m1", 0, pair.name === "hug" ? 0.45 : 0.7, 180, [act("stand", { hold: 0.5 })]),
      ],
      mutuals: [pair],
    });

  // The strike row tests distinguish upper, chest, knee, trunk and floor contacts.
  function goal(y: number, z: number): IAutoMovieMotionTarget {
    return { kind: "point", frame: "world", at: { x: 0, y, z } };
  }
  const upper: IAutoMovieMotionTarget = goal(1.6, 0.5);
  const chest: IAutoMovieMotionTarget = goal(1.25, 0.5);
  const close: IAutoMovieMotionTarget = goal(0.9, 0.5);
  const trunk: IAutoMovieMotionTarget = goal(1, 0.8);
  const low: IAutoMovieMotionTarget = goal(0.05, 0.4);
  for (const name of [
    "chainPunch", "rearChainPunch", "backfist", "hammerfist",
    "horizontalElbow", "risingElbow", "descendingElbow", "spinningElbow",
    "spinningBackfist", "headbutt",
  ] as const) solo(act(name, { at: upper }));
  solo(act("palmHeel", { at: chest }));
  for (const name of [
    "sideKick", "backKick", "hookKick", "crescentKick", "meiaLuaDeFrente", "armada",
    "axeKick", "spinningHookKick", "jumpingSideKick", "pushKick",
  ] as const) solo(act(name, { at: trunk }));
  for (const name of ["leadKnee", "rearKnee"] as const) solo(act(name, { at: close }));
  solo(act("stagePalmStrike", { at: upper }));
  solo(act("stageHeadbutt", { at: upper }));
  for (const name of ["stomp", "legSweep"] as const) solo(act(name, { at: low }));
  solo(act("closeStrike", { at: upper, technique: "horizontalElbow" }));
  solo(act("footStrike", { at: trunk, technique: "side" }));
  for (const action of [
    act("jumpShot", { prop: "ball", at: { x: 0, y: 3.05, z: 4.5 } }),
    act("layup", { prop: "ball", at: { x: 0, y: 3.05, z: 1.5 }, feet: "both" }),
  ])
    fixtures.set(action.name, {
      version: 3,
      seed: action.name,
      performers: [person("a", "m1", 0, 0, 0, [
        act("pickUp", { prop: "ball", handle: "grip", lift: 0.15 }),
        action,
      ])],
      objects: [object("ball", "createSphericalBall", "basketball", 0, 0.35, 0, 0.9)],
      mutuals: [],
    });
  solo(act("rebound", { at: { x: 0, y: 2.8, z: 0.3 } }));
  solo(act("boxOut", { hold: 1, at: { x: 0, y: 3.05, z: 3 } }));
  solo(act("ready", { hold: 1, at: { x: 0, y: 3.05, z: 3 } }));

  const downrange: IAutoMovieMotionTarget = { kind: "point", frame: "world", at: { x: 0, y: 1.5, z: 12 } };
  fixtures.set("spanStirrup", {
    version: 3,
    seed: "spanStirrup",
    performers: [person("a", "m1", 0, 0, 0, [
      act("spanStirrup", { crossbow: "crossbow", hand: "right", foot: "left", lean: 12 }),
    ])],
    objects: [{ ...object("crossbow", "createStageStockBowProp", undefined, 0.08, -0.52, 0, 0.48), fixed: true }],
    mutuals: [],
  });
  fixtures.set("spanCranequin", {
    version: 3,
    seed: "spanCranequin",
    performers: [person("a", "m1", 0, 0, 0, [
      act("spanCranequin", { crossbow: "crossbow", hand: "right", angle: 720, wind: 1.4 }),
    ])],
    objects: [{ ...object("crossbow", "createStageStockBowProp", undefined, -0.05, -0.08, 0, 0.9), fixed: true }],
    mutuals: [],
  });
  fixtures.set("loadBolt", {
    version: 3,
    seed: "loadBolt",
    performers: [person("a", "m1", 0, 0, 0, [
      act("pickUp", { prop: "bolt", handle: "nockGrip", hand: "right", lift: 0 }),
      act("loadBolt", { crossbow: "crossbow", bolt: "bolt", hand: "right" }),
    ])],
    objects: [
      { ...object("crossbow", "createStageStockBowProp", undefined, -0.18, -0.42, 0, 0.98), fixed: true },
      {
        ...object("bolt", "createStageShaftToken", "bolt", -0.22, 0.28, 0, 0.98),
        rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
      },
    ],
    mutuals: [],
  });
  for (const action of [
    act("aim", { crossbow: "crossbow", hand: "right", target: downrange }),
    act("shoot", { crossbow: "crossbow", hand: "right", target: downrange, bolt: "bolt", speed: 50 }),
  ])
    fixtures.set(action.name, {
      version: 3,
      seed: action.name,
      performers: [person("a", "m1", 0, 0, 0, [
        act("pickUp", { prop: "crossbow", handle: "grip", hand: "right", lift: 0 }),
        action,
      ])],
      objects: [
        object("crossbow", "createStageStockBowProp", undefined, -0.18, 0.72, 180, 0.95),
        ...(action.name === "shoot"
          ? [object("bolt", "createStageShaftToken", "bolt", -0.2, 0.5, 0, 1.4)]
          : []),
      ],
      mutuals: [],
    });

  const bowTarget: IAutoMovieMotionTarget = { kind: "point", frame: "world", at: { x: 0, y: 1.5, z: 20 } };
  const bowObj = object("bow", "createBow", "horseBow", 0.22, 0.32, 0, 0.96, { model: "warrior" });
  const quiverObj = object("quiver", "createStageQuiver", undefined, -0.22, 0.14, 0, 0.55);
  const arrowObj = object("arrow", "createArrow", undefined, -0.22, 0.14, 0, 0.82, { model: "westminster", length: 0.78 });
  const pickBow = act("pickUp", { prop: "bow", handle: "grip", hand: "left", lift: 0 });
  fixtures.set("quiverDraw", {
    version: 3,
    seed: "quiverDraw",
    performers: [person("a", "m1", 0, 0, 0, [
      pickBow,
      act("quiverDraw", { arrow: "arrow", quiver: "quiver", bow: "bow", hand: "right", lift: 0.12 }),
    ])],
    objects: [bowObj, quiverObj, arrowObj],
    mutuals: [],
  });
  fixtures.set("nock", {
    version: 3,
    seed: "nock",
    performers: [person("a", "m1", 0, 0, 0, [
      pickBow,
      act("quiverDraw", { arrow: "arrow", quiver: "quiver", bow: "bow", hand: "right", lift: 0.12 }),
      act("nock", { bow: "bow", arrow: "arrow", hand: "right", duration: 0.4, hold: 0.15 }),
    ])],
    objects: [bowObj, quiverObj, arrowObj],
    mutuals: [],
  });
  fixtures.set("drawBow", {
    version: 3,
    seed: "drawBow",
    performers: [person("a", "m1", 0, 0, 0, [
      pickBow,
      act("drawBow", { bow: "bow", hand: "right", target: bowTarget, draw: 0.9, hold: 0.4 }),
    ])],
    objects: [bowObj],
    mutuals: [],
  });
  fixtures.set("loose", {
    version: 3,
    seed: "loose",
    performers: [person("a", "m1", 0, 0, 0, [
      pickBow,
      act("quiverDraw", { arrow: "arrow", quiver: "quiver", bow: "bow", hand: "right", lift: 0.12 }),
      act("nock", { bow: "bow", arrow: "arrow", hand: "right", duration: 0.4, hold: 0.15 }),
      act("drawBow", { bow: "bow", hand: "right", target: bowTarget, draw: 0.9, hold: 0.3 }),
      act("loose", { bow: "bow", arrow: "arrow", hand: "right", speed: 52, target: bowTarget, delay: 0.1, followThrough: 0.35 }),
    ])],
    objects: [bowObj, quiverObj, arrowObj],
    mutuals: [],
  });

  const gunModel = ArchetypeRegistry.build("createCannon", { kind: "fieldGun" });
  const rammerModel = ArchetypeRegistry.build("createStageSpongeRammer", {});
  const gunMuzzle = gunModel.affordance("muzzle").frame.translation;
  const gunVent = gunModel.affordance("vent").frame.translation;
  const gunScrew = gunModel.affordance("screw").frame.translation;
  const gunLanyard = gunModel.affordance("lanyard").frame.translation;
  const rammerShaftY: number = rammerModel.affordance("shaft").frame.translation.y;
  const gunObj = { ...object("gun", "createCannon", "fieldGun", 0, 0, 0), fixed: true };
  const rammerObj = object("rammer", "createStageSpongeRammer", undefined, 0.26, gunMuzzle.z + rammerShaftY + 0.30, 0, 1.04 - rammerShaftY);
  const rammerInvertedObj = {
    ...object("rammer", "createStageSpongeRammer", undefined, 0.26, gunMuzzle.z + rammerShaftY + 0.30, 0, 1.04 + rammerShaftY),
    rotation: { x: 1, y: 0, z: 0, w: 0 },
  };
  const chargeObj = object("charge", "createStageCartridgeProp", undefined, -0.12, gunMuzzle.z - 0.32, 0, 1.02);
  const wireObj = object("wire", "createStagePrimingWire", undefined, 0.18, gunVent.z + 0.34, 0, 0.95);
  for (const name of ["sponge", "ram"] as const)
    fixtures.set(name, {
      version: 3,
      seed: name,
      performers: [person("n1", "m1", 0.45, gunMuzzle.z + rammerShaftY + 0.12, -90, [
        act("pickUp", { prop: "rammer", handle: "shaft", hand: "right", lift: 0 }),
        act(name, { gun: "gun", rammer: "rammer", depth: 0.25 }),
      ])],
      objects: [gunObj, name === "ram" ? rammerInvertedObj : rammerObj],
      mutuals: [],
    });
  fixtures.set("load", {
    version: 3,
    seed: "load",
    performers: [person("n2", "m1", -0.45, gunMuzzle.z - 0.16, 90, [
      act("pickUp", { prop: "charge", handle: "grip", hand: "right", lift: 0 }),
      act("load", { gun: "gun", charge: "charge" }),
    ])],
    objects: [gunObj, chargeObj],
    mutuals: [],
  });
  fixtures.set("prime", {
    version: 3,
    seed: "prime",
    performers: [person("n3", "m1", 0.45, gunVent.z + 0.16, -90, [
      act("pickUp", { prop: "wire", handle: "grip", hand: "right", lift: 0 }),
      act("prime", { kind: "prick", gun: "gun", wire: "wire" }),
    ])],
    objects: [gunObj, wireObj],
    mutuals: [],
  });
  fixtures.set("point", {
    version: 3,
    seed: "point",
    performers: [person("gunner", "m1", gunScrew.x + 0.35, gunScrew.z - 0.35, -45, [
      act("point", { kind: "elevate", gun: "gun", turn: 90 }),
    ])],
    objects: [gunObj],
    mutuals: [],
  });
  fixtures.set("pullLanyard", {
    version: 3,
    seed: "pullLanyard",
    performers: [person("n4", "m1", gunLanyard.x + 0.35, gunLanyard.z - 0.35, -45, [
      act("pullLanyard", { gun: "gun" }),
    ])],
    objects: [gunObj],
    mutuals: [],
  });

  const rifleTarget: IAutoMovieMotionTarget = { kind: "point", frame: "world", at: { x: 0, y: 1.45, z: 10 } };
  const rifleObj = object("rifle", "createStagePercussionRifle", undefined, -0.18, 0.02, 0, 0.98);
  const pickRifle = act("pickUp", {
    prop: "rifle",
    handle: "grip",
    hand: "right",
    lift: 0,
    use: { tip: "muzzle", line: "forearm" },
  });
  for (const action of [
    act("makeReady", { rifle: "rifle", hand: "right", target: rifleTarget, hold: 0.4 }),
    act("presentRifle", { rifle: "rifle", hand: "right", target: rifleTarget, hold: 0.5 }),
    act("fireRifle", { rifle: "rifle", hand: "right", target: rifleTarget, outcome: "fire" }),
    act("misfireRifle", { rifle: "rifle", hand: "right", target: rifleTarget }),
  ])
    fixtures.set(action.name, {
      version: 3,
      seed: action.name,
      performers: [person("a", "m1", 0, 0, 0, [pickRifle, action])],
      objects: [rifleObj],
      mutuals: [],
    });
  return fixtures;
}
