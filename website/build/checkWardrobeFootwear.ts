import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanSegment,
  IAutoMoviePhysicalShape,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { strict as assert } from "node:assert";

import { SCENE_FPS } from "../src/scenes/SCENE_FPS";
import type { checkSceneTakes } from "./checkSceneTakes";

/** Inspect the real heel-counter grip, body and prop across both footwear transfers. */
export namespace checkWardrobeFootwear {
  /** The default, another seed, other body and novice wardrobe takes. */
  export const READERS: readonly checkSceneTakes.IReader[] = [{
    scene: "wardrobe-change",
    takes: [0, 1, 2, 3],
    read,
  }];
}

function read({ performance }: checkSceneTakes.IPlayed): void {
  const segments = performance.segments("actor");
  const on = segments.find((segment) => kind(segment) === "footwearOn");
  const off = segments.find((segment) => kind(segment) === "footwearOff");
  assert.ok(on && off, "the take has both seated footwear exchanges");
  const body = on.context.body;
  const bounds = AutoMovieEngineFilmTolerance;
  const shoes = on.context.prop("shoe").prop.shapes ?? [];
  const pullStays = shoes.filter(({ id }) => id.endsWith("pull-stay"));
  assert.ok(pullStays.length !== 0, "the shoe has its actual pull stays");
  const neutral = body.colliders.segments;
  const upperArm = neutral.filter(({ bone }) => bone === "leftUpperArm");
  const upperLeg = neutral.filter(({ bone }) => bone === "leftUpperLeg");
  const shank = neutral.filter(({ bone }) => bone === "leftLowerLeg");
  const palm = neutral.filter(({ bone }) => bone === "leftHand");
  const ring = neutral.filter(({ bone }) => bone.startsWith("leftRing"));
  const thumb = neutral.filter(({ bone }) => bone.startsWith("leftThumb"));
  const leftLeg = [...upperLeg, ...shank, ...neutral.filter(({ bone }) =>
    bone === "leftFoot" || bone === "leftToes",
  )];
  const bonesAt = performance.bones("actor");
  const shoeAt = performance.prop("shoe");
  const diagnostics: string[] = [];
  const groups = [
    material(upperArm, [...upperLeg, ...shank], bounds.SELF),
    material(ring, shank, bounds.SELF),
    material(palm, shoes, bounds.RIGID),
    material(thumb, pullStays, bounds.RIGID),
    material(leftLeg, shoes, bounds.RIGID),
  ];
  const playback = ["hips", "leftHand", "leftLowerArm", "leftRingProximal", "leftFoot", "rightFoot"] as const;

  for (const segment of [on, off]) {
    const donning: boolean = segment === on;
    const ready: number = cue(segment, "footwearReady");
    const release: number = cue(segment, donning ? "footwearWorn" : "footwearClear");
    const transfer: number = donning ? release : ready;
    const from = segment.entryTime;
    const into = segment.end;
    const initial = bonesAt(from);
    const sockets = [body.surfaces.sockets.seat, body.surfaces.sockets.heelRight,
      body.surfaces.sockets.ballRight];
    const fixed = sockets.map((socket) => point(initial, socket));
    const inHand = AutoMovieEngineRigidTransform.prepareRelative(
      boneAt(bonesAt(donning ? from : transfer), "leftHand"),
    )(shoeAt(donning ? from : transfer));
    const worn = AutoMovieEngineRigidTransform.prepareRelative(
      boneAt(bonesAt(transfer), "leftFoot"),
    )(shoeAt(transfer));
    const samples: Set<number> = new Set([from, into, ready, release, transfer]);
    for (const { time } of segment.motion.events) {
      const filmTime: number = segment.offset + time;
      if (filmTime >= from && filmTime <= into) samples.add(filmTime);
    }
    for (let index: number = 1; from + index / SCENE_FPS < into; ++index)
      samples.add(from + index / SCENE_FPS);
    // The recorded upper-arm/leg penetrations were between gallery frames.
    // https://github.com/samchon/automovie/issues/4671
    for (const local of [1.796, 1.8905]) {
      const recorded = segment.offset + local;
      if (donning && from <= recorded && recorded <= into) samples.add(recorded);
    }
    const observed = new Map<number, readonly IAutoMovieRigidTransform[]>();
    for (const time of [...samples].sort((a, b) => a - b)) {
      const bones: IAutoMovieResolvedBones = bonesAt(time);
      const shoe: IAutoMovieRigidTransform = shoeAt(time);
      observed.set(time, [shoe, ...playback.map((bone) => boneAt(bones, bone))]);
      if (sockets.some((socket, index) =>
        AutoMovieEngineVector3.distance(point(bones, socket), fixed[index]!) > bounds.SLIP,
      )) diagnostics.push(`${segment.id}: support slip at ${time.toFixed(3)} s`);
      const held: boolean = donning ? time < transfer : time >= transfer;
      const local: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.prepareRelative(
        boneAt(bones, held ? "leftHand" : "leftFoot"),
      )(shoe);
      if (!near(local, held ? inHand : worn))
        diagnostics.push(`${segment.id}: shoe slips on its carrier at ${time.toFixed(3)} s`);
      for (const group of groups) {
        const finding: string | undefined = group(bones, shoe);
        if (finding !== undefined)
          diagnostics.push(`${segment.id}: ${finding} at ${time.toFixed(3)} s`);
      }
    }
    assert.ok(near(shoeAt(transfer - 1e-6), shoeAt(transfer + 1e-6)),
      `${segment.id}: discontinuous shoe transfer`);
    for (const [time, expected] of [...observed].reverse()) {
      const bones = bonesAt(time);
      const reported = [shoeAt(time), ...playback.map((bone) => boneAt(bones, bone))];
      assert.ok(expected.every((frame, index) => near(frame, reported[index]!)),
        `${segment.id}: reverse seek changes the scene at ${time.toFixed(3)} s`);
    }
    const bones = bonesAt(transfer);
    const replayed = [shoeAt(transfer), ...playback.map((bone) => boneAt(bones, bone))];
    assert.deepEqual(replayed, observed.get(transfer), `${segment.id}: transfer does not replay`);
  }
  const returned = shoeAt(performance.end);
  assert.ok(AutoMovieEngineVector3.distance(returned.position,
    { x: 0.43, y: 0.73, z: 0.25 }) <= bounds.SITE, "the shoe returns to the desk");
  assert.equal(diagnostics.length, 0, diagnostics.slice(0, 12).join("\n"));
}

function kind(segment: IAutoMovieMotionHumanSegment): unknown {
  return segment.name === "wardrobe" && "kind" in segment.params
    ? segment.params.kind : undefined;
}

function cue(segment: IAutoMovieMotionHumanSegment, name: string): number {
  const event = segment.motion.events.find((candidate) => candidate.name === name);
  assert.ok(event, `missing ${name}`);
  return segment.offset + event.time;
}

function boneAt(
  bones: IAutoMovieResolvedBones,
  bone: AutoMovieHumanoidBone,
): IAutoMovieRigidTransform {
  return AutoMovieEngineRigidTransform.bone(bones[AutoMovieEngineBoneIndex[bone]]!);
}

function point(
  bones: IAutoMovieResolvedBones,
  socket: { bone: AutoMovieHumanoidBone; point: IAutoMovieVector3 },
): IAutoMovieVector3 {
  return AutoMovieEngineRigidTransform.preparePoint(boneAt(bones, socket.bone))(socket.point);
}

function near(a: IAutoMovieRigidTransform, b: IAutoMovieRigidTransform): boolean {
  return AutoMovieEngineVector3.distance(a.position, b.position) <= AutoMovieEngineFilmTolerance.SITE &&
    AutoMovieEngineQuaternion.angle(a.rotation, b.rotation) <=
      AutoMovieEngineFilmTolerance.SITE_ATTITUDE * (Math.PI / 180);
}

function material(
  first: readonly IAutoMovieMotionHumanColliders.ISegment[],
  second: readonly (IAutoMovieMotionHumanColliders.ISegment | IAutoMoviePhysicalShape)[],
  tolerance: number,
): (bones: IAutoMovieResolvedBones, shoe: IAutoMovieRigidTransform) => string | undefined {
  const pairs = first.flatMap((a) => second.flatMap((b) =>
    a.shapes.flatMap((shape) => ("bone" in b ? b.shapes : [b]).map((other) => ({
      a, b, parts: `${a.bone}/${shape.id} and ${"bone" in b ? b.bone : "shoe"}/${other.id}`,
      distance: AutoMovieEnginePhysics.preparePhysicalShapePairDistance(shape, other),
    }))),
  ));
  return (bones, shoe) => {
    for (const { a, b, parts, distance } of pairs) {
      const gap = distance(placed(a, bones), "bone" in b ? placed(b, bones) : shoe, -tolerance);
      if (gap < -tolerance) return `${parts} overlap by ${(-1000 * gap).toFixed(1)} mm`;
    }
    return undefined;
  };
}

function placed(
  part: IAutoMovieMotionHumanColliders.ISegment,
  bones: IAutoMovieResolvedBones,
): IAutoMovieRigidTransform {
  return AutoMovieEngineRigidTransform.prepareCompose(
    boneAt(bones, part.bone as AutoMovieHumanoidBone),
  )({ position: part.offset, rotation: part.rotation });
}
