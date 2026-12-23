import { AutoMovieMotionHumanBend, AutoMovieMotionHumanPace, AutoMovieMotionHumanPlay } from "@automovie/motions";
import { AutoMovieGeometrySpace } from "@automovie/geometry";
import { type IPlaygroundComposition, requireScene, SceneArchetype, SceneBuild } from "@automovie/gallery";
import type { IAutoMovieMotionFrameTargetWorld } from "@automovie/interface";

import { MOTION_SOLO_TRIALS } from "../MOTION_SOLO_TRIALS";
import { profileLoadFixtures } from "./profileLoadFixtures";

const { act, person, mutual, object, seat, worn }: typeof SceneBuild = SceneBuild;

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
  const identity = { x: 0, y: 0, z: 0, w: 1 } as const;
  const worldAt = (x: number, y: number, z: number): IAutoMovieMotionFrameTargetWorld => ({
    type: "world",
    transform: { position: { x, y, z }, rotation: identity },
  });
  const closedFingers = [
    { type: "pose", digit: "thumb", flexion: [40, 45, 50] },
    { type: "pose", digit: "index", flexion: [75, 85, 65] },
    { type: "pose", digit: "middle", flexion: [80, 90, 70] },
    { type: "pose", digit: "ring", flexion: [80, 90, 70] },
    { type: "pose", digit: "little", flexion: [80, 90, 70] },
  ] as const;
  const openFingers = [
    { type: "pose", digit: "thumb", flexion: [0, 0, 0], spread: 10 },
    { type: "pose", digit: "index", flexion: [0, 0, 0], spread: 5 },
    { type: "pose", digit: "middle", flexion: [0, 0, 0] },
    { type: "pose", digit: "ring", flexion: [0, 0, 0], spread: -5 },
    { type: "pose", digit: "little", flexion: [0, 0, 0], spread: -10 },
  ] as const;
  const scissorsFingers = [
    ...closedFingers.filter(({ digit }) => digit !== "index" && digit !== "middle"),
    { type: "pose", digit: "index", flexion: [0, 0, 0], spread: 10 },
    { type: "pose", digit: "middle", flexion: [0, 0, 0], spread: -10 },
  ] as const;
  const heave = {
    chest: [4, 0, 0] as const,
    leftShoulder: [0, 6, 0] as const,
    rightShoulder: [0, 6, 0] as const,
  };
  // Expression, ritual and expressive template tests use these standing inputs.
  solo(act("laugh", {
    approach: 0.25,
    recover: 0.35,
    pulses: [{ duration: 0.3, peak: 0.12, angles: { ...heave, jaw: [12, 0, 0] } }],
  }));
  solo(act("cry", {
    approach: 0.3,
    recover: 0.4,
    hands: { action: "coverCheek", side: "right" },
    pulses: [{ duration: 0.4, peak: 0.16, angles: heave }],
  }));
  solo(act("painClutch", {
    site: "head",
    hand: "right",
    approach: 0.35,
    hold: 0.6,
    recover: 0.4,
    guard: { chest: [6, 0, 0] },
  }));
  solo(act("vocalize", {
    kind: "shout",
    approach: 0.25,
    hold: 0.6,
    recover: 0.35,
    angles: { jaw: [18, 0, 0], head: [-8, 0, 0] },
  }));
  solo(act("signOfCross", { hand: "right", rite: "latin", recover: 0.45 }));
  solo(act("genuflect", { step: 0.45, lower: 0.6, settle: 0.35, hands: 0.5, posture: "entered" }));
  solo(act("mountainPose", { hold: 1, sway: 0 }));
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
    ...AutoMovieMotionHumanPlay.SIGN_ROUND,
    side: "left",
    sign: "rock",
    fist: closedFingers,
    signs: { rock: closedFingers, paper: openFingers, scissors: scissorsFingers },
    seconds: { raise: 0.3, down: 0.1, up: 0.1, show: 0.2, hold: 0.3, withdraw: 0.3 },
  }));

  // The everyday capture cases enter from standing or an occupied chair.
  solo(act("takeAKnee", { kind: "one", knee: "right", step: 0.45, lower: 0.65, settle: 0.35, hands: 0.5, hold: 3, posture: "entered" }));
  solo(act("squatSit", { degrees: 120, pitch: 18, descend: 0.8, hold: 3, ascend: 0.8 }));
  solo(act("shiftStandingWeight", { by: 0.05, duration: 0.6, hold: 0.6, returnDuration: 0.8 }));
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
  solo(act("jumpingJump", { foot: "left", to: SceneBuild.to(0, 1), apex: 0.45, push: 0.35, recover: 0.5 }));
  solo(act("stagger", { speed: 0.8 }));
  solo(act("reactToCue", {
    target: { kind: "point", frame: "world", at: { x: 0, y: 1.5, z: 3 } },
    reaction: "cheer",
    latency: 0.2,
    clock: {
      phases: [
        { name: "prepare", length: 0.25, fixed: true },
        { name: "stroke", length: 0.5, fixed: true },
        { name: "retract", length: 0.35, fixed: true },
      ],
    },
    operations: [],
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
  // Pass the authored floor to the motion so preparation includes routing.
  const { to }: typeof SceneBuild = SceneBuild;
  solo(act("navigate", {
    floor: {
      area: {
        outer: AutoMovieGeometrySpace.footprintRing([to(-4, -2), to(4, -2), to(4, 8), to(-4, 8)]),
        holes: [],
      },
      obstacles: [{ footprint: [to(-1, 2), to(1, 2), to(1, 4), to(-1, 4)] }],
      clearance: 0.5,
    },
    to: to(0, 6), wait: 0.4, seconds: 10, hold: 0.2,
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
      act("crouchWalk", { target: floor(0.8, -0.6), pace: AutoMovieMotionHumanPace.SLOW, pelvis: -0.05, seconds: 4 }),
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
  solo(act("turnOver", { stage: 1.2, hold: 0.5, to: "supine", via: "left" }),
    act("lieDown", { kneel: 1.2, stage: 1.2, kind: "prone", from: "standing", hold: 0.25 }));
  solo(act("logRoll", { type: "halfTurns", halfTurns: 2, toward: "left", seconds: 2.4 }),
    act("lieDown", { kneel: 1.2, stage: 1.2, kind: "prone", from: "standing", hold: 0.25 }));
  const sitTiming = { descent: 0.9, forward: 0.6, settle: 0.5, hold: 0.5 } as const;
  const sit: SceneBuild.Action = act("seatedTransitionsSit", { seat: seat("chair"), ...sitTiming });
  const slumpSit: SceneBuild.Action = act("seatedTransitionsSit", { seat: seat("chair"), ...sitTiming, posture: { trunk: { pitch: 12 } } });
  for (const [entry, action] of [
    [undefined, sit],
    [sit, act("shift", { by: 0.08, side: "left", seatOff: 0.16, seatContact: 0.71, seconds: 0.9 })],
    [sit, act("rise", { seatOff: 0.9, standing: 2.15, seconds: 2.5 })],
    [slumpSit, act("crossAnkleOverKnee", {
      side: "right",
      knee: { type: "site", site: "kneeLeft" },
      travel: 0.85 * 1.25,
      hold: 1.5,
    })],
    [sit, act("seatedHeelBounce", { side: "left", count: 4, cadence: 3, amplitude: 0.03 })],
  ] as const)
    fixtures.set(action.name, {
      version: 3, seed: action.name,
      performers: [person("a", "m2", 0, 0.3, 0, entry === undefined ? [action] : [entry, action])],
      objects: [object("chair", "createSeat", "office", 0, 0, 0, 0, { mass: 14, seatWidth: 0.48 })],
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
      person("a", "m1", 0, 0, 0, [act("whisper", {
        partner: "b", ear: "left", approach: 0.5, hold: 1, withdraw: 0.5,
        offset: { position: { x: 0, y: 0, z: 0.04 }, rotation: identity },
      })]),
      person("b", "m1", 0, 0.45, 90, [act("stand", { hold: 6 })]),
    ],
    mutuals: [],
  });
  fixtures.set("kiss", {
    version: 3, seed: "kiss",
    performers: [
      person("a", "m1", 0, 0, 0, [act("kiss", {
        target: { type: "site", entity: "b", site: "cheekLeft" },
        approach: 0.5, hold: 0.8, withdraw: 0.5,
      })]),
      person("b", "m1", 0, 0.45, 180, [act("stand", { hold: 6 })]),
    ],
    mutuals: [],
  });
  for (const [separation, pair] of [
    [0.45, mutual({ name: "hug", cast: { one: "a", other: "b" }, params: { approach: 0.4, hold: 0.8, withdraw: 0.4 } })],
    [0.7, mutual({
      name: "fistBump",
      cast: { initiator: "a", responder: "b" },
      params: { approach: 0.4, hold: 0.3, withdraw: 0.4, width: 0.08, sides: { initiator: "right", responder: "right" } },
    })],
  ] as const)
    fixtures.set("mutual:" + pair.name, {
      version: 3, seed: pair.name,
      performers: [
        person("a", "m1", 0, 0, 0, [act("stand", { hold: 0.5 })]),
        person("b", "m1", 0, separation, 180, [act("stand", { hold: 0.5 })]),
      ],
      mutuals: [pair],
    });

  // The strike row tests distinguish upper, chest, knee, trunk and floor contacts.
  const upper: IAutoMovieMotionFrameTargetWorld = worldAt(0, 1.6, 0.5);
  const chest: IAutoMovieMotionFrameTargetWorld = worldAt(0, 1.25, 0.5);
  const close: IAutoMovieMotionFrameTargetWorld = worldAt(0, 0.9, 0.5);
  const trunk: IAutoMovieMotionFrameTargetWorld = worldAt(0, 1, 0.8);
  const low: IAutoMovieMotionFrameTargetWorld = worldAt(0, 0.05, 0.4);
  const guardGlove = { fist: { type: "site" as const, site: "chin" } };
  const gloves = {
    left: { lead: guardGlove, rear: guardGlove },
    right: { lead: guardGlove, rear: guardGlove },
  };
  const blowTiming = (target: IAutoMovieMotionFrameTargetWorld) => ({
    target,
    lead: "left" as const,
    outcome: { type: "land" as const },
    speed: 6,
    through: { x: 0, y: 0, z: 1 },
    windup: { target: worldAt(-0.15, target.transform.position.y, 0.25) },
    preparation: 0.2,
    delivery: 0.15,
    followSeconds: 0.12,
    follow: 0.1,
  });
  const blowBase = (target: IAutoMovieMotionFrameTargetWorld) => ({
    ...blowTiming(target),
    recovery: 0.3,
    body: { type: "entered" as const, props: {} },
  });
  const standingSupport = (side: "left" | "right") => [
    { effector: { type: "foot" as const, side, point: "sole" as const }, start: "start", end: "end" },
  ];
  const spinBlow = (target: IAutoMovieMotionFrameTargetWorld) => ({
    ...blowTiming(target),
    recovery: 0.3,
    contacts: standingSupport("left"),
    turn: "right" as const,
  });
  const handBlow = (target: IAutoMovieMotionFrameTargetWorld, side: "left" | "right") => ({
    ...blowBase(target),
    gloves,
    lead: "left" as const,
    bend: AutoMovieMotionHumanBend.arm(side, "hips", 1, 0),
  });
  solo(act("chainPunch", handBlow(upper, "left")));
  solo(act("rearChainPunch", handBlow(upper, "right")));
  solo(act("backfist", handBlow(upper, "left")));
  solo(act("hammerfist", handBlow(upper, "right")));
  for (const name of [
    "horizontalElbow", "risingElbow", "descendingElbow", "headbutt",
  ] as const) solo(act(name, blowBase(upper)));
  for (const name of ["spinningElbow", "spinningBackfist"] as const)
    solo(act(name, spinBlow(upper)));
  solo(act("palmHeel", handBlow(chest, "right")));
  for (const name of [
    "sideKick", "backKick", "hookKick", "crescentKick", "meiaLuaDeFrente",
    "axeKick", "pushKick",
  ] as const) solo(act(name, blowBase(trunk)));
  for (const name of ["armada", "spinningHookKick"] as const)
    solo(act(name, spinBlow(trunk)));
  const { delivery: _delivery, ...kick } = blowTiming(trunk);
  solo(act("jumpingSideKick", { ...kick, feet: "both", apex: 0.44, absorb: 0.25 }));
  for (const name of ["leadKnee", "rearKnee"] as const) solo(act(name, blowBase(close)));
  solo(act("stagePalmStrike", { hand: "right", at: upper, share: 0.6, delivery: 0.2, recovery: 0.3, speed: 5 }));
  solo(act("stageHeadbutt", { at: upper, share: 0.6, delivery: 0.2, recovery: 0.3, speed: 4 }));
  for (const name of ["stomp", "legSweep"] as const) solo(act(name, blowBase(low)));
  solo(act("closeStrike", { ...blowBase(upper), arm: "rear", technique: "horizontalElbow" }));
  solo(act("footStrike", { ...blowBase(trunk), leg: "rear", technique: "side" }));
  const courtHandGoal = (side: "left" | "right", y: number, z: number) => ({
    effector: { type: "hand" as const, side, surface: "palm" as const },
    target: {
      type: "world" as const,
      transform: {
        position: { x: side === "left" ? 0.18 : -0.18, y, z },
        // Quarter-turn local +Y toward the ball on each side, matching AutoMovieMotionHumanCourt.
        rotation: { x: 0, y: 0, z: (side === "left" ? 1 : -1) * Math.SQRT1_2, w: Math.SQRT1_2 },
      },
    },
    freedom: { type: "sphere" as const, normal: { x: 0, y: 1, z: 0 } },
    track: "live" as const,
  });
  const shotArm = (side: "left" | "right") => ({
    gather: courtHandGoal(side, 1.25, 0.35),
    lift: courtHandGoal(side, 1.75, 0.32),
    release: courtHandGoal(side, 2.05, 0.38),
    follow: courtHandGoal(side, 2.1, 0.45),
  });
  const shotHands = {
    left: { held: shotArm("left"), open: shotArm("left") },
    right: { held: shotArm("right"), open: shotArm("right") },
  };
  const jumpBase = {
    launch: { type: "course" as const, start: "support" as const, apex: 0.45 },
    depth: 55,
    load: 0.25,
    gather: 0.2,
    recover: 0.4,
  };
  for (const action of [
    act("jumpShot", {
      ...jumpBase,
      prop: "ball",
      at: { x: 0, y: 3.05, z: 4.5 },
      aim: { type: "target", target: { type: "world", transform: { position: { x: 0, y: 3.05, z: 4.5 }, rotation: identity } }, duration: 0.85, tolerance: 0 },
      air: [0.35, 0.25, 0.4],
      hands: shotHands,
    }),
    act("layup", {
      ...jumpBase,
      prop: "ball",
      at: { x: 0, y: 3.05, z: 1.5 },
      feet: "both",
      aim: { type: "target", target: { type: "world", transform: { position: { x: 0, y: 3.05, z: 1.5 }, rotation: identity } }, duration: 0.5, tolerance: 0 },
      air: [0.35, 0.25, 0.4],
      hands: shotHands,
    }),
  ])
    fixtures.set(action.name, {
      version: 3,
      seed: action.name,
      performers: [person("a", "m1", 0, 0, 0, [
        act("pickUp", { prop: "ball", handle: "grip", hand: "right", lift: 0.15, reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("right") }),
        action,
        act("stand", { hold: 0.5 }),
      ])],
      objects: [object("ball", "createSphericalBall", "basketball", 0, 0.35, 0, 0.9)],
      mutuals: [],
    });
  solo(act("rebound", { ...jumpBase, at: { x: 0, y: 2.8, z: 0.3 }, grab: 0.5, arms: "yield" }));
  const stanceHands = {
    left: courtHandGoal("left", 1.1, 0.35),
    right: courtHandGoal("right", 1.1, 0.35),
  };
  solo(act("boxOut", { hands: stanceHands, set: 0.35, hold: 1, relax: 0.35, depth: 45, pitch: 15, at: { x: 0, y: 3.05, z: 3 } }));
  solo(act("ready", { hands: stanceHands, set: 0.35, hold: 1, relax: 0.35, depth: 45, pitch: 15, at: { x: 0, y: 3.05, z: 3 } }));

  const downrangeGoal = worldAt(0, 1.45, 0.45);
  const downrangeRecoil = worldAt(0, 1.52, 0.42);
  // Full string travel of the stock crossbow to the catch of its lock
  // (Payne-Gallwey, The Crossbow, 1903, p. 134: 5.5 in = 0.1397 m).
  const crossbowTravel: number = 0.1397;
  fixtures.set("spanStirrup", {
    version: 3,
    seed: "spanStirrup",
    performers: [person("a", "m1", 0, 0, 0, [
      act("spanStirrup", {
        crossbow: "crossbow", hand: "right", foot: "left",
        approach: 0.4, draw: 0.8, release: 0.4, travel: crossbowTravel, lean: 12,
      }),
    ])],
    objects: [{ ...object("crossbow", "createStageStockBowProp", undefined, 0.08, -0.52, 0, 0.48, { triggerTravel: 0.004, spanning: "cranequin" }), fixed: true }],
    mutuals: [],
  });
  fixtures.set("spanCranequin", {
    version: 3,
    seed: "spanCranequin",
    performers: [person("a", "m1", 0, 0, 0, [
      act("spanCranequin", {
        crossbow: "crossbow", hand: "right",
        approach: 0.4, release: 0.4, angle: 720, wind: 1.4,
      }),
    ])],
    objects: [{ ...object("crossbow", "createStageStockBowProp", undefined, -0.05, -0.08, 0, 0.9, { triggerTravel: 0.004, spanning: "cranequin" }), fixed: true }],
    mutuals: [],
  });
  fixtures.set("loadBolt", {
    version: 3,
    seed: "loadBolt",
    performers: [person("a", "m1", 0, 0, 0, [
      act("pickUp", { prop: "bolt", handle: "nockGrip", hand: "right", lift: 0, reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("right") }),
      act("loadBolt", { crossbow: "crossbow", bolt: "bolt", hand: "right", carry: 0.45, releaseSeconds: 0.2, release: 0.35, setback: 0.04, retreat: 0.04 }),
    ])],
    objects: [
      { ...object("crossbow", "createStageStockBowProp", undefined, -0.18, -0.42, 0, 0.98, { triggerTravel: 0.004, spanning: "cranequin" }), fixed: true },
      {
        ...object("bolt", "createStageShaftToken", "bolt", -0.22, 0.28, 0, 0.98, {
          model: "nmm11461", headWidth: 0.014, mass: 0.068, pinch: 0.03,
        }),
        rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
      },
    ],
    mutuals: [],
  });
  const stockBoltObj = object("bolt", "createStageShaftToken", "bolt", -0.2, 0.5, 0, 1.4, {
    model: "nmm11461", headWidth: 0.014, mass: 0.068, pinch: 0.03,
  });
  for (const [action, extraObjects] of [
    [act("aim", { crossbow: "crossbow", hand: "right", goal: downrangeGoal, raise: 0.45, hold: 0.5 }), []],
    [act("shoot", {
      crossbow: "crossbow", hand: "right", goal: downrangeGoal, recoil: downrangeRecoil,
      press: 0.2, rise: 0.12, recover: 0.35, bolt: "bolt", speed: 50,
    }), [stockBoltObj]],
  ] as const)
    fixtures.set(action.name, {
      version: 3,
      seed: action.name,
      performers: [person("a", "m1", 0, 0, 0, [
        act("pickUp", { prop: "crossbow", handle: "grip", hand: "right", lift: 0, reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("right") }),
        action,
      ])],
      objects: [
        object("crossbow", "createStageStockBowProp", undefined, -0.18, 0.72, 180, 0.95, { triggerTravel: 0.004, spanning: "cranequin" }),
        ...extraObjects,
      ],
      mutuals: [],
    });

  const bowLine = {
    type: "aimed" as const,
    at: { type: "link" as const, link: "rightEye" as const },
    toward: worldAt(0, 1.5, 20),
    roll: { type: "world" as const, transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: -Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 } } },
  };
  const bowObj = object("bow", "createBow", "horseBow", 0.22, 0.32, 0, 0.96, {
    model: "warrior", depth: 0.025, nockHeight: 0.012, riserLength: 0.25,
  });
  const quiverObj = object("quiver", "createStageQuiver", undefined, -0.22, 0.14, 0, 0.55, {
    length: 0.5, diameter: 0.09, slots: 12, mass: 0.65,
  });
  // Point down on the quiver's floor at 0.55 m, the nock 0.78 m above it.
  const arrowObj = {
    ...object("arrow", "createArrow", undefined, -0.22, 0.14, 0, 1.33, {
      model: "westminster", length: 0.78, pinch: 0.03,
    }),
    rotation: { x: 1, y: 0, z: 0, w: 0 },
  };
  const pickBow = act("pickUp", { prop: "bow", handle: "grip", hand: "left", lift: 0, reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("left") });
  const drawArrow = act("quiverDraw", {
    arrow: "arrow", quiver: "quiver", bow: "bow", hand: "right",
    lift: 0.12, reach: 0.4, gripClosed: 0.12, liftOff: 0.35,
  });
  fixtures.set("quiverDraw", {
    version: 3,
    seed: "quiverDraw",
    performers: [person("a", "m1", 0, 0, 0, [
      pickBow,
      drawArrow,
    ])],
    objects: [bowObj, quiverObj, arrowObj],
    mutuals: [],
  });
  fixtures.set("nock", {
    version: 3,
    seed: "nock",
    performers: [person("a", "m1", 0, 0, 0, [
      pickBow,
      drawArrow,
      act("nock", { bow: "bow", arrow: "arrow", hand: "right", duration: 0.4, hold: 0.15, release: 0.16 }),
    ])],
    objects: [bowObj, quiverObj, arrowObj],
    mutuals: [],
  });
  fixtures.set("drawBow", {
    version: 3,
    seed: "drawBow",
    performers: [person("a", "m1", 0, 0, 0, [
      pickBow,
      act("drawBow", { bow: "bow", hand: "right", line: bowLine, raise: 0.45, draw: 0.9, hold: 0.4, drawTravel: 0.35 }),
    ])],
    objects: [bowObj],
    mutuals: [],
  });
  fixtures.set("loose", {
    version: 3,
    seed: "loose",
    performers: [person("a", "m1", 0, 0, 0, [
      pickBow,
      drawArrow,
      act("nock", { bow: "bow", arrow: "arrow", hand: "right", duration: 0.4, hold: 0.15, release: 0.16 }),
      act("drawBow", { bow: "bow", hand: "right", line: bowLine, raise: 0.45, draw: 0.9, hold: 0.3, drawTravel: 0.35 }),
      act("loose", { bow: "bow", arrow: "arrow", hand: "right", speed: 52, line: bowLine, delay: 0.1, release: 0.15, followThrough: 0.35 }),
    ])],
    objects: [bowObj, quiverObj, arrowObj],
    mutuals: [],
  });

  // Each drill of the crew alone works the gun of the crew's scene.
  const gunObj = requireScene("cannon-crew").composition!.objects!.find(({ subject }) => subject === "gun")!;
  const gunModel = SceneArchetype.model(gunObj);
  const gunMuzzle = gunModel.affordance("muzzle").frame.translation;
  const gunVent = gunModel.affordance("vent").frame.translation;
  const gunScrew = gunModel.affordance("screw").frame.translation;
  const gunLanyard = gunModel.affordance("lanyard").frame.translation;
  const rammerShaftY = SceneArchetype.model(object("rammer", "createStageSpongeRammer", undefined, 0, 0, 0))
    .affordance("shaft").frame.translation.y;
  const rammerObj = object("rammer", "createStageSpongeRammer", undefined, 0.26, gunMuzzle.z + rammerShaftY + 0.30, 0, 1.04 - rammerShaftY);
  const rammerInvertedObj = {
    ...object("rammer", "createStageSpongeRammer", undefined, 0.26, gunMuzzle.z + rammerShaftY + 0.30, 0, 1.04 + rammerShaftY),
    rotation: { x: 1, y: 0, z: 0, w: 0 },
  };
  const chargeObj = object("charge", "createStageCartridgeProp", undefined, -0.12, gunMuzzle.z - 0.32, 0, 1.02, { diameter: 0.0165 });
  const wireObj = object("wire", "createStagePrimingWire", undefined, 0.18, gunVent.z + 0.34, 0, 0.95, { mass: 0.026 });
  for (const [name, tool] of [
    ["sponge", rammerObj],
    ["ram", rammerInvertedObj],
  ] as const)
    fixtures.set(name, {
      version: 3,
      seed: name,
      performers: [person("n1", "m1", 0.45, gunMuzzle.z + rammerShaftY + 0.12, -90, [
        act("pickUp", { prop: "rammer", handle: "shaft", hand: "right", lift: 0, reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("right") }),
        act(name, { gun: "gun", rammer: "rammer", hand: "right", depth: 0.25, reach: 0.35, stroke: 0.7, relax: 0.35 }),
      ])],
      objects: [gunObj, tool],
      mutuals: [],
    });
  fixtures.set("load", {
    version: 3,
    seed: "load",
    performers: [person("n2", "m1", -0.45, gunMuzzle.z - 0.16, 90, [
      act("pickUp", { prop: "charge", handle: "grip", hand: "right", lift: 0, reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("right") }),
      act("load", { gun: "gun", charge: "charge", hand: "right", carry: 0.4, releaseSeconds: 0.18, release: 0.35, setback: 0.04, retreat: 0.04 }),
    ])],
    objects: [gunObj, chargeObj],
    mutuals: [],
  });
  fixtures.set("prime", {
    version: 3,
    seed: "prime",
    performers: [person("n3", "m1", 0.45, gunVent.z + 0.16, -90, [
      act("pickUp", { prop: "wire", handle: "grip", hand: "right", lift: 0, reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("right") }),
      act("prime", { kind: "prick", gun: "gun", wire: "wire", hand: "right", reach: 0.3, stroke: 0.4, relax: 0.3 }),
    ])],
    objects: [gunObj, wireObj],
    mutuals: [],
  });
  fixtures.set("point", {
    version: 3,
    seed: "point",
    performers: [person("gunner", "m1", gunScrew.x + 0.35, gunScrew.z - 0.35, -45, [
      act("point", { kind: "elevate", gun: "gun", hand: "right", turn: 90, reach: 0.35, gripClosed: 0.14, stroke: 0.45, relax: 0.35 }),
    ])],
    objects: [gunObj],
    mutuals: [],
  });
  fixtures.set("pullLanyard", {
    version: 3,
    seed: "pullLanyard",
    performers: [person("n4", "m1", gunLanyard.x + 0.35, gunLanyard.z - 0.35, -45, [
      act("pullLanyard", { gun: "gun", hand: "right", reach: 0.35, gripClosed: 0.14, stroke: 0.45, relax: 0.35 }),
    ])],
    objects: [gunObj],
    mutuals: [],
  });

  const rifleGoal = worldAt(0, 1.45, 0.45);
  const rifleRecoil = worldAt(0, 1.52, 0.4);
  const rifleObj = object("rifle", "createStagePercussionRifle", undefined, -0.18, 0.02, 0, 0.98);
  const pickRifle = act("pickUp", {
    prop: "rifle",
    handle: "grip",
    hand: "right",
    lift: 0,
    reach: 0.45,
    gripClosed: 0.12,
    liftOff: 0.2,
    lifted: 0.35,
    carry: SceneBuild.carryTarget("right"),
    use: { tip: "muzzle", line: "forearm" },
  });
  for (const action of [
    act("makeReady", { rifle: "rifle", hand: "right", goal: rifleGoal, yaw: 0, raise: 0.45, hold: 0.4 }),
    act("presentRifle", { rifle: "rifle", hand: "right", goal: rifleGoal, yaw: 0, raise: 0.45, hold: 0.5 }),
    act("fireRifle", {
      rifle: "rifle", hand: "right", goal: rifleGoal, yaw: 0, hold: 0.4,
      press: 0.2, recoil: rifleRecoil, rise: 0.12, recover: 0.35, outcome: "fire",
    }),
    act("misfireRifle", {
      rifle: "rifle", hand: "right", goal: rifleGoal, yaw: 0, hold: 0.4,
      press: 0.2, misfire: { goal: rifleRecoil, recover: 0.35 },
    }),
  ])
    fixtures.set(action.name, {
      version: 3,
      seed: action.name,
      performers: [person("a", "m1", 0, 0, 0, [pickRifle, action])],
      objects: [rifleObj],
      mutuals: [],
    });

  // Standing exercise, chain-playing tool/handling/camera templates, carried walk, and seated mount.
  solo(act("exercise", {
    kind: "squat",
    count: 1,
    tempo: { eccentricDuration: 1.5, bottomPauseDuration: 0.2, concentricDuration: 1.2 },
    pause: 0.3,
    effort: {
      pitch: 30,
      joints: {
        leftUpperLeg: [110, 0, 0],
        rightUpperLeg: [110, 0, 0],
        leftLowerLeg: [115, 0, 0],
        rightLowerLeg: [115, 0, 0],
        leftFoot: [30, 0, 0],
        rightFoot: [30, 0, 0],
        leftUpperArm: [95, 5, 0],
        rightUpperArm: [95, 5, 0],
        leftLowerArm: [5, 0, 0],
        rightLowerArm: [5, 0, 0],
      },
    },
    rest: {
      joints: {
        leftUpperArm: [90, 5, 0],
        rightUpperArm: [90, 5, 0],
        leftLowerArm: [5, 0, 0],
        rightLowerArm: [5, 0, 0],
      },
    },
  }));

  fixtures.set("photographPlaying", {
    version: 3,
    seed: "photographPlaying",
    performers: [person("a", "f1", 0, 0, 0, [
      act("pickUp", {
        prop: "camera",
        handle: "grip",
        hand: "right",
        lift: 0.05,
        reach: 0.45,
        gripClosed: 0.12,
        liftOff: 0.2,
        lifted: 0.35,
        carry: SceneBuild.carryTarget("right"),
        use: { tip: "screen", line: "across", at: { region: "noseBridge" } },
      }),
      act("photographPlaying", {
        prop: "camera",
        hand: "right",
        approach: 0.5,
        hold: 0.8,
        recover: 0.5,
        target: worldAt(0, 1.5, 5),
      }),
    ])],
    objects: [worn("camera", "createCamera", undefined, "a", "chest", { x: 0, y: 0, z: 0.14 })],
    mutuals: [],
  });

  fixtures.set("putDownPlaying", {
    version: 3,
    seed: "putDownPlaying",
    performers: [person("a", "m1", 0, 0, 0, [
      act("pickUp", {
        prop: "mug",
        handle: "handle",
        hand: "right",
        lift: 0.08,
        reach: 0.45,
        gripClosed: 0.12,
        liftOff: 0.2,
        lifted: 0.35,
        carry: SceneBuild.carryTarget("right"),
      }),
      act("putDownPlaying", {
        prop: "mug",
        hand: "right",
        to: { x: -0.22, y: SceneBuild.COUNTER_TOP, z: 0.38 },
        carry: 0.45,
        releaseSeconds: 0.2,
        release: 0.35,
        setback: 0.05,
        retreat: 0.05,
      }),
    ])],
    objects: [
      object("mug", "createDrinkware", "mug", -0.22, 0.38, 270, SceneBuild.COUNTER_TOP, {
        wall: 0.004, handleLoop: 0.052, handleOpening: 0.03, handleDiameter: 0.012, mass: 0.31,
      }),
    ],
    mutuals: [],
  });

  fixtures.set("useToolPlaying", {
    version: 3,
    seed: "useToolPlaying",
    performers: [person("a", "f1", 0, 0, 0, [
      act("pickUp", {
        prop: "spoon",
        handle: "grip",
        hand: "right",
        lift: 0.08,
        reach: 0.45,
        gripClosed: 0.12,
        liftOff: 0.2,
        lifted: 0.35,
        carry: SceneBuild.carryTarget("right"),
        use: { tip: "face", line: "square" },
      }),
      act("useToolPlaying", {
        prop: "spoon",
        side: "right",
        on: {
          type: "offset",
          of: { type: "site", entity: "pan", site: "inside" },
          axes: "world",
          transform: { position: { x: 0, y: 0.04, z: 0 }, rotation: identity },
        },
        count: 2,
        cycleSeconds: 0.7,
        approach: 0.45,
        recover: 0.45,
        stroke: {
          type: "trace",
          path: {
            type: "circle",
            radius: 0.035,
            turns: 1,
            start: "near",
            opening: { type: "site", entity: "pan", site: "rim" },
          },
        },
      }),
    ])],
    objects: [
      { ...object("pan", "createVessel", "saucepan", -0.18, 0.39, 0, SceneBuild.COUNTER_TOP, { mass: 1.2 }), fixed: true },
      {
        ...object("spoon", "createTool", "spoon", -0.28, 0.32, 0, SceneBuild.COUNTER_TOP + 0.005, {
          length: 0.15, bowl: 0.04, gripDiameter: 0.01, mass: 0.04,
        }),
        rotation: { x: -0.5, y: -0.5, z: -0.5, w: 0.5 },
      },
    ],
    mutuals: [],
  });

  fixtures.set("walkWithLoad", {
    version: 3,
    seed: "walkWithLoad",
    performers: [person("a", "m2", 0, 0, 0, [
      act("pickUp", {
        prop: "caseR",
        handle: "handle",
        hand: "right",
        lift: 0,
        reach: 0.45,
        gripClosed: 0.12,
        liftOff: 0.2,
        lifted: 0.35,
      }),
      act("walkWithLoad", {
        loads: [{ prop: "caseR", side: "right", pose: { position: { x: -0.26, y: 0.77, z: 0.12 }, rotation: identity } }],
        seconds: 1.5,
        hold: 0.5,
        route: { target: worldAt(0, 0, 1.0) },
      }),
    ])],
    objects: [
      object("caseR", "createBag", "briefcase", -0.26, 0.12, 90, 0.46, {
        width: 0.42, height: 0.31, depth: 0.1, handleDiameter: 0.02, mass: 1.4,
      }),
    ],
    mutuals: [],
  });

  fixtures.set("mountSeated", {
    version: 3,
    seed: "mountSeated",
    performers: [person("a", "m2", 0, -0.1, 0, [
      act("everydaySit", {
        seat: { type: "site", entity: "bike", site: "seat" },
        descent: 0.6,
        forward: 0.4,
        settle: 0.3,
        hold: 0.25,
      }),
      act("mountSeated", {
        on: "bike",
        seat: "seat",
        feet: { left: "leftFootrest", right: "rightFootrest" },
        flanks: { left: "leftFlank", right: "rightFlank" },
        leave: 0.2,
        transfer: 0.5,
        dwell: 0.3,
        // Clear the 0.18 m motorcycle footrest height with 6 cm swing margin.
        lift: 0.24,
      }),
    ])],
    objects: [
      {
        ...object("bike", "createMotorcycle", "motorcycle", 0, 0, 0, 0, {
          seatWidth: 0.3, seatDepth: 0.35, gripDiameter: 0.022225,
          forkRise: 0.2, forkBack: 0.3, pegRadius: 0.012, footrestHeight: 0.18,
        }),
        trajectory: {
          at: 4.6,
          cruise: 0.5,
          acceleration: 0.6,
          deceleration: 0.6,
          transition: 0.5,
          legs: [{ kind: "straight", length: 2 }],
        },
      },
    ],
    mutuals: [],
  });
  return fixtures;
}
