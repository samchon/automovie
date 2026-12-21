import { AutoMovieArchetypeFrame } from "@automovie/archetypes";
import { createProfileCompiler } from "../profileCompiler";
import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import { ArchetypeRegistry, SceneBuild } from "@automovie/gallery";
import { PlaygroundBodies, PlaygroundChain } from "@automovie/gallery/compute";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionPerformance,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { admitted, origin, profileEntityLocation } from "../profile-entities/plan";
import {
  held,
  inHand,
  modelSolids,
  pose,
  rigProp,
  site,
  stage,
  stock,
  type HumanCases,
  type IRigPropLink,
} from "./stage";

/** Read a standing performer's crown frame once to stage headwear clearances. */
function crownFrame(bodyId: "m1" | "f1", z: number, yaw: number): IAutoMovieRigidTransform {
  const compiler = createProfileCompiler();
  try {
    const film = admitted(compiler.motion.prepare({
      type: "performance",
      id: "profile-human-crown",
      location: profileEntityLocation,
      performers: [{
        id: "p",
        location: profileEntityLocation,
        seed: "crown",
        source: {
          type: "spawn",
          subject: PlaygroundBodies.source(bodyId, "p"),
          frame: {
            position: { x: 0, y: 0, z },
            rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(yaw),
          },
        },
        profile: { proficiency: { type: "level", level: "trained" } },
        actions: admitted(PlaygroundChain.build({
          version: 1,
          seed: "crown",
          performers: [SceneBuild.person("p", bodyId, 0, z, yaw, [SceneBuild.act("stand", { hold: 0.2 })])],
          mutuals: [],
        })).get("p")!.actions,
      }],
    }, { keypoints: ["p"] }));
    const placed = admitted(film.aim("p", { kind: "self", region: "crown" }, { filmSecond: 0 }));
    const head = admitted(film.read({ filmSecond: 0 })).performers[0]!.bones![AutoMovieGeometryBoneIndex.head]!;
    return {
      position: placed.point,
      rotation: head.worldRotation,
    };
  } finally {
    compiler.close();
  }
}

/** A stage helmet with 15% horizontal cavity clearance and angled side handles. */
function stagedHelmet(): IAutoMovieMotionPerformance.IProp {
  const crown = crownFrame("m1", 0, 0);
  const shell = ArchetypeRegistry.build("createCyclingHelmet", {
    width: 0.22, depth: 0.28, height: 0.14,
  });
  const entry = AutoMovieGeometryRigidTransform.prepareCompose(crown)({
    position: { x: 0, y: -0.005, z: 0.19 },
    rotation: origin.rotation,
  });
  const wear = shell.affordance("wear");
  const sites: IAutoMovieAffordance[] = [{
    ...wear,
    frame: AutoMovieArchetypeFrame.facing(wear.frame.translation, { x: 0, y: -1, z: 0 }, { x: -1, y: 0, z: 0 }),
  }];
  function widen(point: IAutoMovieVector3): IAutoMovieVector3 {
    return { x: 1.15 * point.x, y: point.y, z: 1.15 * point.z };
  }
  const shapes: IAutoMoviePhysicalShape[] = modelSolids(shell.declaration).map((shape) =>
    shape.kind === "hull"
      ? {
          ...shape,
          transform: { ...shape.transform, position: widen(shape.transform.position) },
          points: shape.points.map(widen),
        }
      : shape,
  );
  for (const [id, sign] of [["brace", 1], ["hold", -1]] as const) {
    const position: IAutoMovieVector3 = { x: sign * 0.175, y: 0.09, z: 0.03 };
    const frame = AutoMovieArchetypeFrame.facing(position, { x: sign, y: 0.25, z: 0 }, { x: 0, y: -0.35, z: -1 });
    const axis = AutoMovieArchetypeFrame.axis(frame, "x");
    const radius = 0.013;
    const halfLength = 0.055;
    sites.push({
      id, kind: "handle", frame, extent: null, grip: "power", symmetry: "round",
      aperture: 2 * radius, length: 2 * halfLength,
    });
    shapes.push({
      id: `${id}-bar`, material: "plastic", kind: "capsule", radius, halfLength,
      transform: { position, rotation: AutoMovieGeometryMath.rotationBetween({ x: 0, y: 1, z: 0 }, axis) },
    });
    const end = AutoMovieGeometryVector3.addScaled(position, axis, halfLength);
    const inner = sign * 0.08;
    shapes.push({
      id: `${id}-mount`, material: "plastic", kind: "box",
      transform: { position: { ...end, x: (inner + end.x) / 2 }, rotation: origin.rotation },
      halfExtents: { x: Math.abs(end.x - inner) / 2, y: 0.009, z: 0.009 },
    });
  }
  return rigProp("helmet", entry, sites, shapes, {
    points: Object.fromEntries(sites.map((item) => [
      item.id, { point: item.frame.translation, normal: AutoMovieArchetypeFrame.axis(item.frame, "y") },
    ])),
  });
}

/** A stage neck loop with angled grips clearing the recipient's head. */
function stagedNeckLoop(): IAutoMovieMotionPerformance.IProp {
  const crown = crownFrame("f1", 0.44, 0);
  const ribbon = ArchetypeRegistry.build("createNecklace", {
    kind: "ribbon", length: 0.9, breadth: 0.22,
  });
  const shapes: IAutoMoviePhysicalShape[] = modelSolids(ribbon.declaration);
  const affordances: IAutoMovieAffordance[] = ribbon.affordances.filter(({ kind }) => kind !== "handle");
  const points: Record<string, IAutoMovieMotionHumanProp.IPointsEntry> = Object.fromEntries(
    affordances.map((item) => [
      item.id, { point: item.frame.translation, normal: AutoMovieArchetypeFrame.axis(item.frame, "y") },
    ]),
  );
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const pitch = AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(30);
  const yaw = AutoMovieGeometryQuaternion.prepareAxisAngle(up);
  for (const [id, sign] of [["holdLeft", 1], ["holdRight", -1]] as const) {
    const position: IAutoMovieVector3 = { x: sign * 0.175, y: 0.11, z: 0.03 };
    const turn = AutoMovieGeometryQuaternion.multiply(yaw(sign * 25), pitch);
    const frame = AutoMovieArchetypeFrame.facing(
      position,
      AutoMovieGeometryQuaternion.rotateVector(turn, { x: sign, y: 0.25, z: 0 }),
      AutoMovieGeometryQuaternion.rotateVector(turn, { x: 0, y: -0.35, z: -1 }),
    );
    const radius = 0.013;
    const halfLength = 0.055;
    affordances.push({
      id, kind: "handle", frame, extent: null, grip: "power", symmetry: "round",
      aperture: 2 * radius, length: 2 * halfLength,
    });
    shapes.push({
      id: `${id}-bar`, kind: "capsule", material: "plastic", radius, halfLength,
      transform: {
        position,
        rotation: AutoMovieGeometryMath.rotationBetween(up, AutoMovieArchetypeFrame.axis(frame, "x")),
      },
    });
    points[id] = { point: position, normal: AutoMovieArchetypeFrame.axis(frame, "y") };
  }
  return rigProp("loop", pose(0, crown.position.y - 0.06, 0.24), affordances, shapes, { points });
}

/** A fixed two-slider demonstration rig. Both pad pairs travel with their own body. */
function zipper(): IAutoMovieMotionPerformance.IProp {
  const x = { x: 1, y: 0, z: 0 };
  const up = { x: 0, y: 1, z: 0 };
  const affordances: IAutoMovieAffordance[] = [];
  const links: IRigPropLink[] = [];
  function slider(id: string, center: number, travel: number, sign: number, halfLength: number): void {
    const part: string = id + "Body";
    const axis: IAutoMovieVector3 = { x: sign, y: 0, z: 0 };
    const drive: IAutoMovieAffordance = site(id, "slider");
    drive.frame.rotation = AutoMovieGeometryMath.rotationBetween(x, axis);
    affordances.push({ ...drive, travel, parts: [part] });
    links.push({
      id,
      axis,
      travel,
      start: 0,
      shapes: [{
        id: part, kind: "box", material: "metal", transform: pose(center, 0, 0),
        halfExtents: { x: halfLength, y: 0.004, z: 0.004 },
      }],
    });
    const thumb = site(id + "Thumb", "surface", { x: center, y: 0.004, z: 0 });
    const index = site(id + "Index", "surface", { x: center, y: -0.004, z: 0 });
    index.frame.rotation = { x: 1, y: 0, z: 0, w: 0 };
    affordances.push({ ...thumb, rides: id }, { ...index, rides: id });
  }
  slider("pin", 0.18, 0.012, -1, 0.006);
  slider("pull", -0.18, 0.026, 1, 0.004);
  const mouth = site("mouth", "circular-aperture", { x: 0.171, y: 0, z: 0 });
  const seat = site("seat", "socket", { x: 0.162, y: 0, z: 0 });
  const dock = site("dock", "socket", { x: 0.171, y: 0, z: 0 });
  for (const point of [mouth, seat, dock])
    point.frame.rotation = AutoMovieGeometryMath.rotationBetween(up, x);
  affordances.push({ ...mouth, radius: 0.007 }, seat, { ...dock, rides: "pull" });
  return rigProp("zip", pose(0, 1.12, 0.34), affordances, [], { fixed: true, links });
}

/** Use a live receiving performer for the hand-off and wear cases. */
export function wardrobe(cases: HumanCases): void {
  const { act, person }: typeof SceneBuild = SceneBuild;
  function contact(site: string): IAutoMovieMotionFrameTargetSite {
    return { type: "site", entity: "zip", site };
  }
  stage(cases, act("separatingZip", {
    direction: "close", side: "right",
    pin: { pull: [contact("pinThumb"), contact("pinIndex")], articulation: "pin" },
    pull: { pull: [contact("pullThumb"), contact("pullIndex")], articulation: "pull" },
    mouth: "mouth", seat: "seat", dock: "dock",
    approach: 1, firstStroke: 1, secondStroke: 1, settle: 1,
  }), () => [zipper()]);
  stage(cases, act("dressGlasses", {
    prop: "glasses",
    hand: "right",
    setback: 0.05,
    retreat: 0.06,
    approach: 0.5,
    recover: 0.5,
    ready: { type: "world", transform: pose(0, 1.62, 0.22) },
    stroke: 0.4,
    hold: 0.3,
  }),
    () => [inHand("glasses", "createSpectacles", "hold")]);
  stage(cases, act("dressHelmet", { prop: "helmet", lift: 1, lower: 1, seat: 0.25, recover: 0.75 }),
    () => [stagedHelmet()], [
      act("pickUp", { prop: "helmet", handle: "hold", hand: "right", lift: 0, reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("right") }),
      act("pickUp", { prop: "helmet", handle: "brace", hand: "left", lift: 0, reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("left") }),
    ]);
  function recipient(distance: number, yaw: number = 180): SceneBuild.Performer[] {
    return [person("b", "f1", 0, distance, yaw, [act("stand", { hold: 6 })])];
  }
  stage(cases, act("slipRing", {
    prop: "ring",
    partner: "b",
    hand: "left",
    finger: "ring",
    side: "right",
    setback: 0.03,
    retreat: 0.05,
    approach: 0.5,
    recover: 0.5,
    ready: { type: "world", transform: pose(0, 1.05, 0.4) },
    share: 0.5,
    supportShare: 0.5,
    align: 0.4,
    stroke: 0.4,
    withdraw: 0.3,
  }), () => [inHand("ring", "createFingerRing", "hold")], [],
    [person("b", "f1", 0, 0.76, 180, [act("presentHand", {
      side: "left",
      hold: 4,
      approach: 0.4,
      recover: 0.4,
      target: { type: "world", transform: pose(0.12, 1.05, 0.4) },
    })])]);
  stage(cases, act("dressPartner", {
    prop: "medal",
    partner: "b",
    region: "sternum",
    point: "wear",
    setback: 0.05,
    retreat: 0.06,
    approach: 0.5,
    recover: 0.5,
    hold: 0.3,
  }),
    () => [inHand("medal", "createMedal", "hold")], [], recipient(0.56));
  stage(cases, act("coatPartner", {
    prop: "coat",
    partner: "b",
    hold: 1,
    setback: 0.06,
    retreat: 0.08,
    seat: { type: "offset", of: { type: "link", entity: "b", link: "chest" }, transform: pose(0, 0.14, 0) },
    approach: 0.6,
    recover: 0.5,
  }),
    () => [stock("coat", "createStageJacket", pose(-0.24, 1.15, 0.34), {
      width: 0.39,
      depth: 0.3,
      sleeveWidth: 0.19,
      sleeveLength: 0.04,
      length: 0.48,
      zipTravel: 0.15,
      mass: 0.46,
    })], [
      act("pickUp", { prop: "coat", handle: "backCollar", hand: "right", lift: 0.2, reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("right") }),
    ], recipient(0.54, 0));
  stage(cases, act("bindPartner", {
    prop: "ribbon",
    partner: "b",
    region: "wristLeft",
    point: "wear",
    setback: 0.05,
    retreat: 0.06,
    approach: 0.5,
    recover: 0.5,
    hold: 0.3,
    bond: { to: { type: "site", entity: "b", site: "wristRight" }, length: 0.66 },
  }), () => [held("ribbon", "right", [site("wear", "socket")])], [], recipient(0.5));
  stage(cases, act("placeOverHead", {
    prop: "loop", partner: "b", lift: 1, lower: 1, seat: 0.25, recover: 0.5,
  }), () => [stagedNeckLoop()], [
    act("pickUp", { prop: "loop", handle: "holdRight", hand: "right", lift: 0, reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("right") }),
    act("pickUp", { prop: "loop", handle: "holdLeft", hand: "left", lift: 0, reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("left") }),
  ], [{ ...person("b", "f1", 0, 0.44, 0, [act("stand", { hold: 6 })]), y: -0.1 }]);
}
