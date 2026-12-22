import {
  AutoMovieArchetypeClinicalMedical,
  AutoMovieArchetypeCompactMirror,
  AutoMovieArchetypeMakeupItem,
} from "@automovie/archetypes";
import { SceneBuild } from "@automovie/gallery";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionPerformance,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanGroomingTasks as Grooming,
  AutoMovieMotionHumanMedical as Medical,
  AutoMovieMotionHumanTasks as Tasks,
} from "@automovie/motions";

import { PROFILE_SPECIMENS } from "../profileSpecimens";
import { bedside } from "./bedside";
import { humanPlan, inHand, pose, stage, stock, type HumanCases } from "./stage";

/** Seconds to and from the first and last contact of a care act. */
const TIMING = { approach: 0.7, withdraw: 0.6 } as const;

/** Where the wall behind the basin stands ahead of the performer, metres. */
const BASIN_WALL: number = 0.74;

function siteOf(entity: string, site: string): IAutoMovieMotionFrameTargetSite {
  return { type: "site", entity, site };
}

function world(x: number, y: number, z: number, yaw: number = 0): IAutoMovieMotionFrameTargetWorld {
  return { type: "world", transform: turned(x, y, z, yaw) };
}

/** A place with a heading, in degrees about `+Y`. */
function turned(x: number, y: number, z: number, yaw: number): IAutoMovieRigidTransform {
  return {
    position: { x, y, z },
    rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(yaw),
  };
}

/** A prop that stays where it is set. */
function fixture(
  subject: string,
  producer: string,
  frame: IAutoMovieRigidTransform,
  params: Record<string, unknown>,
): IAutoMovieMotionPerformance.IProp {
  return { ...stock(subject, producer, frame, params), fixed: true };
}

/** Wash, shave and dress the hair at a basin, then stage care, collapse and shared lifting. */
export function care(cases: HumanCases): void {
  const { act, person }: typeof SceneBuild = SceneBuild;
  const basin = (): IAutoMovieMotionPerformance.IProp =>
    fixture("basin", "createWashbasin", turned(0, 0, BASIN_WALL, 180), PROFILE_SPECIMENS.washbasin);
  const mirror = (): IAutoMovieMotionPerformance.IProp =>
    fixture("mirror", "createMirror", turned(0, 0, BASIN_WALL, 180), PROFILE_SPECIMENS.wallMirror);
  const glass: IAutoMovieMotionFrameTarget = siteOf("mirror", "face");

  stage(cases, act("brushTeeth", {
    ...TIMING, toothbrush: "toothbrush", tip: "face", hand: "right",
    quadrants: ["left", "front", "right"],
    strokesPerQuadrant: Grooming.BRUSHING.strokes,
    quadrantSeconds: Grooming.BRUSHING.quadrantSeconds,
    rinseAndSpit: { washbasin: "basin", seconds: 0.8, aboveMetres: 0.15 },
  }), () => [inHand("toothbrush", "createToothbrush", "grip", "right", PROFILE_SPECIMENS.toothbrush), basin()]);
  stage(cases, act("washFaceAndHands", {
    ...TIMING, mode: "hands", washbasin: "basin", tap: "basin", lever: "tap", spout: "spout",
    cycles: 4, cycleSeconds: 0.5, operateTap: true, strokeMetres: 0.05,
  }), () => [basin()]);
  stage(cases, act("towelDry", {
    ...TIMING, mode: "hair", towel: "towel",
    sites: { left: "frontLeftCorner", right: "frontRightCorner" },
    cycles: 5, cycleSeconds: 0.5, strokeMetres: 0.05,
  }), () => [inHand("towel", "createCloth", "frontRightCorner", "right", {
    id: "towel", ...PROFILE_SPECIMENS.bathTowel,
  })]);
  stage(cases, act("combOrBrushHair", {
    ...TIMING, prop: "comb", site: "face", hand: "right", path: "topBack",
    strokes: 4, strokeSeconds: 0.8, steadyWithOtherHand: true, mirror: glass,
  }), () => [inHand("comb", "createComb", "grip", "right", PROFILE_SPECIMENS.comb), mirror()]);
  stage(cases, act("shaveFace", {
    ...TIMING, razor: "razor", blade: "face", hand: "right",
    zones: ["cheekRight", "chin", "upperLip"], mirror: glass, washbasin: "basin",
    rinseBetweenZones: true, strokes: 3, strokeSeconds: 0.6, strokeMetres: 0.04, rinseSeconds: 0.8,
  }), () => [
    inHand("razor", "createShavingRazor", "grip", "right", PROFILE_SPECIMENS.razor), basin(), mirror(),
  ]);

  // The glass is held a forearm ahead of the eyes, its +Y toward them.
  const view: IAutoMovieMotionFrameTargetWorld = {
    type: "world",
    transform: {
      position: { x: 0.05, y: 1.5, z: 0.36 },
      rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(-90),
    },
  };
  stage(cases, act("applyMakeup", {
    ...TIMING, kind: "brushPowder", applicator: "brush", tip: "tip", hand: "right",
    compact: "compact", mirror: "mirrorFace", view, targetSide: "right",
    strokes: 5, strokeSeconds: 0.5, strokeMetres: 0.03,
  }), () => [
    inHand("brush", "createMakeupItem", "grip", "right", {
      kind: "makeupBrush", ...AutoMovieArchetypeMakeupItem.REFERENCE.makeupBrush,
    }),
    inHand("compact", "createMakeupItem", "grip", "left", {
      kind: "compactMirror", ...AutoMovieArchetypeMakeupItem.REFERENCE.compactMirror,
    }),
  ]);
  stage(cases, act("checkCompactMirror", {
    ...TIMING, compact: "compact", mirror: "face", hand: "left", view, holdSeconds: 1.5,
  }), () => [inHand("compact", "createCompactMirror", "baseGrip", "left", {
    kind: "clamshellCompact", ...AutoMovieArchetypeCompactMirror.REFERENCE.clamshellCompact,
  })]);
  // The valve wall stands ahead of the bather and the tray is set flush with the floor.
  stage(cases, act("showerWash", {
    ...TIMING, shower: "shower", control: "control", stage: "operateControl", duration: 4, cycles: 4,
  }), () => [fixture("shower", "createShower", turned(-0.5, -0.013, 0, 90), PROFILE_SPECIMENS.shower)]);

  const patient = (): SceneBuild.Performer[] => [
    person("b", "f1", 0, 0.55, 180, [act("stand", { hold: 8 })]),
  ];
  stage(cases, act("checkVitals", {
    ...TIMING, mode: "radialPulse", patient: "b", hand: "right", holdSeconds: 2, checkWatch: true,
  }), () => [], [], patient());
  stage(cases, act("auscultateStethoscope", {
    ...TIMING, stethoscope: "stethoscope", chestPiece: "chestpiece", patient: "b",
    sites: ["chestUpperLeft", "chestUpperRight", "chestLowerLeft"], hand: "right",
    dwellPerSiteSeconds: 1.2,
    donAndDoff: { left: "leftEarpiece", right: "rightEarpiece", seconds: 0.8 },
  }), () => [inHand("stethoscope", "createClinicalMedical", "chestpiece", "right", {
    kind: "stethoscope", ...AutoMovieArchetypeClinicalMedical.REFERENCE.stethoscope,
  })], [], patient());
  stage(cases, act("administerInjection", {
    ...TIMING, syringe: "syringe", tip: "needleTip", patient: "b", region: "deltoidLeft",
    hand: "right", injectSeconds: 1.5, swab: { seconds: 1.2, strokes: 3, strokeMetres: 0.03 },
  }), () => [inHand("syringe", "createClinicalMedical", "barrelGrip", "right", {
    kind: "syringe", ...AutoMovieArchetypeClinicalMedical.REFERENCE.syringe,
  })], [], patient());

  function faint(holdSeconds: number): SceneBuild.Action {
    return act("faintAndCollapse", {
      kind: "faintDrop", preSwaySeconds: Medical.PRE_SWAY_SECONDS,
      dropSeconds: 0.8, restSeconds: 0.8, holdSeconds,
    });
  }
  stage(cases, faint(2), () => []);
  stage(cases, act("regainConsciousness", {
    wakeSeconds: 1.5, riseSeconds: 2.5, lead: "right",
    route: [
      { stage: "sit", time: "seated", posture: { both: { hip: 90, knee: 90 } } },
      { stage: "squat", time: "rise", posture: { both: { hip: 110, knee: 115 } } },
    ],
  }), () => [], [faint(0.5)]);
  stage(cases, act("chairSlump", {
    preSwaySeconds: Medical.PRE_SWAY_SECONDS, slumpSeconds: 1.2, holdSeconds: 2,
    slumpDegrees: 30, headDegrees: 30,
  }), () => [fixture("chair", "createSeat", pose(0, 0, 0), PROFILE_SPECIMENS.officeChair)], [
    act("seatedTransitionsSit", {
      seat: siteOf("chair", "seat"), descent: 0.9, forward: 0.6, settle: 0.5, hold: 0.5,
    }),
  ]);

  // The casualty stands to the rescuer's left and lies back across their front, so
  // the chest comes to rest ahead of the kneeling rescuer.
  stage(cases, act("cprCompressionsAndRescue", {
    ...Tasks.CPR, casualty: "b", approachSeconds: 0.6,
    checkResponsiveness: { seconds: 1 }, airwayTiltAfter: { seconds: 1.5 },
  }), () => [], [
    act("stand", { hold: 4 }),
    act("kneel", {
      kind: "both", knee: "right", step: 0.5, lower: 0.7, settle: 0.4, hold: 0.3,
      rise: false, posture: "entered",
    }),
  ], [person("b", "m2", 1.15, 0.42, 90, [act("lieDown", {
    kind: "supine", lead: "right", side: "right", from: "standing", kneel: 1.2, stage: 1.2, hold: 28,
  })])]);

  const pull: SceneBuild.Action = act("pullBlanketOver", {
    mode: "selfInBed", blanket: "blanket",
    edges: { left: "topEdgeLeft", right: "topEdgeRight" },
    to: { left: world(1, 0.65, -0.3), right: world(0.6, 0.65, -0.3) },
    approach: 0.6, pullSeconds: 1.2, withdraw: 0.6,
  });
  cases.set(pull.name, {
    motions: ["seatedTransitionsSit", "lieOnSurface", pull.name],
    actionCount: 3,
    prepare: () => {
      const { bed, entry, lie } = bedside("f1");
      // The blanket lies over the legs with its top edge at the hips.
      return humanPlan([person("a", "f1", entry.x, entry.z, entry.yaw, [...lie, pull])], [
        bed, stock("blanket", "createBlanket", pose(0.8, 0.62, 0.55), PROFILE_SPECIMENS.lapBlanket),
      ]).prepare();
    },
  });

  // Two people face each other over the table, each at one long edge.
  const table = (x: number, y: number): IAutoMovieRigidTransform => pose(x, y, 0.7);
  function move(z: number, yaw: number): SceneBuild.Action {
    return act("twoPersonFurnitureMove", {
      prop: "table", frame: world(0, 0, 0),
      holders: [
        { subject: "a", side: "left", site: "rearLeftLift" },
        { subject: "a", side: "right", site: "rearRightLift" },
        { subject: "b", side: "left", site: "frontRightLift" },
        { subject: "b", side: "right", site: "frontLeftLift" },
      ],
      rest: table(0, 0), lifted: table(0, 0.12), arrived: table(1, 0.12), destination: table(1, 0),
      route: { target: world(1, 0, z, yaw), facing: "entry" },
      liftSeconds: 1.2, setDownSeconds: 1.2,
    });
  }
  stage(cases, move(0, 0), () => [stock("table", "createTable", table(0, 0), PROFILE_SPECIMENS.smallTable)],
    [], [person("b", "m2", 0, 1.4, 180, [move(1.4, 180)])]);
}
