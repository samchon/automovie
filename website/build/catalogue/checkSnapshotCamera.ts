import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryPhysics,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import { AutoMovieCoreFilmTolerance, AutoMovieCoreKinematics } from "@automovie/core";
import type {
  IAutoMovieMotionHumanSegment,
  IAutoMoviePhysicalShape,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { AutoMovieMotionHumanPosture } from "@automovie/motions";
import assert from "node:assert/strict";

import { SceneTake, SCENES_GESTURES } from "@automovie/gallery";
import { PlaygroundPerformance } from "@automovie/gallery/compute";

/**
 * Read both hands during both photographs of the maintained Snapshot take. The
 * contact skin and the landmarks retain the physical checks from #3755.
 */
export function checkSnapshotCamera(): void {
  const scene = SCENES_GESTURES.find((entry) => entry.id === "snapshot")!;
  const composition = SceneTake.apply(scene.composition!, scene.takes[0]!);
  assert.equal(
    composition.objects!.find((object) => object.subject === "camera")!
      .producer,
    "createCamera",
    "Snapshot uses the named camera",
  );
  const prepared = PlaygroundPerformance.prepare(composition);
  assert(prepared.success);
  const { performance } = prepared.value;
  const photos = performance
    .segments("fay")
    .filter((segment) => segment.name === "photograph");
  assert.equal(photos.length, 2);
  const gil = performance.performers.find(({ subject }) => subject === "gil");
  assert.ok(gil, "the staged portrait subject is present");
  const face = gil.body.surfaces.regions.face;
  const facePoint =
    AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(face);
  const gilBones = performance.bones(gil.subject);
  const lensAt = performance.site("camera", "lens");
  const checkGripAt: ReturnType<typeof prepareGripCheck> = prepareGripCheck(performance, photos[0]!);
  for (const photo of photos) {
    const grip = photo.motion.contacts.find(
      (contact) =>
        contact.part === "leftHand" &&
        contact.kind === "grip" &&
        contact.support.kind === "prop" &&
        contact.support.subject === "camera",
    );
    const duration: number = photo.motion.end;
    assert(Number.isFinite(duration) && duration > 0, "invalid photograph duration");
    const supported: number = photo.motion.events.find(
      (event) => event.name === "strokeStart",
    )!.time;
    const shutter: number = photo.motion.events.find(
      (event) => event.name === "stroke",
    )!.time;
    const shutterShare: number = shutter / duration;
    assert(
      grip !== undefined &&
        grip.start === supported / duration &&
        grip.start <= shutterShare &&
        shutterShare < grip.end,
      "the support closes before the shutter and persists through the hold",
    );
    const midGrip: number = ((grip.start + grip.end) / 2) * duration;
    for (const time of [supported, shutter, midGrip])
      checkGripAt(photo.offset + time);
    const target = facePoint(
      gilBones(photo.entryTime)[AutoMovieGeometryBoneIndex[face.bone]]!,
    );
    const reading: ReturnType<typeof lensAt> = lensAt(photo.offset + supported);
    if (!reading.success)
      assert.fail(reading.errors.map(({ path, reason }): string => `${path}: ${reason}`).join("\n"));
    const lens: IAutoMovieRigidTransform = reading.value;
    const ray = AutoMovieGeometryQuaternion.rotateVector(lens.rotation, {
      x: 0, y: 1, z: 0,
    });
    const toward = AutoMovieGeometryVector3.normalize(
      AutoMovieGeometryVector3.subtract(target, lens.position),
    );
    assert.ok(
      AutoMovieGeometryVector3.dot(ray, toward) >=
        Math.cos(AutoMovieCoreFilmTolerance.SITE_ATTITUDE * Math.PI / 180),
      "the displayed lens points at Gil's entry face when the support hand closes",
    );
  }
}

/**
 * Both photographs use Fay's body and the same camera. Bind the neutral
 * hand shapes to each contact site once, then read only their world poses.
 */
function prepareGripCheck(
  performance: PlaygroundPerformance.IBuilt["performance"],
  photo: IAutoMovieMotionHumanSegment,
): (seconds: number) => void {
  const camera = photo.context.prop("camera").prop;
  const propAt: ReturnType<typeof performance.prop> = performance.prop("camera");
  const body = photo.context.body;
  const bonesAt: ReturnType<typeof performance.bones> = performance.bones("fay");
  const nose = body.surfaces.regions.noseBridge;
  const headIndex: number = AutoMovieGeometryBoneIndex[nose.bone];
  const screen = camera.affordances!.find(
    (affordance) => affordance.id === "screen",
  )!.frame.translation;
  const skin: number = AutoMovieCoreFilmTolerance.SELF;
  const fingers: RegExp = /^(left|right)(Hand|Thumb|Index|Middle|Ring|Little)/;
  const place = AutoMovieMotionHumanPosture.prepareColliderPlacement(body);
  const rod = camera.shapes!.find((shape) => shape.id === "grip");
  const shell = camera.shapes!.find((shape) => shape.id === "body");
  assert(rod && shell?.kind === "box" && shell.transform);
  const half = shell.halfExtents;
  const centre = shell.transform.position;
  // The supporting hand meets the outer lower front corner of the case.
  const support: IAutoMoviePhysicalShape = {
    ...shell,
    transform: {
      ...shell.transform,
      position: {
        x: centre.x + (3 * half.x) / 4,
        y: centre.y - (3 * half.y) / 4,
        z: centre.z + half.z / 2,
      },
    },
    halfExtents: { x: half.x / 4, y: half.y / 4, z: half.z / 2 },
  };
  type Distance = ReturnType<typeof AutoMovieGeometryPhysics.preparePhysicalShapePairDistance>;
  const pairs: Map<IAutoMoviePhysicalShape, readonly [Distance, Distance]> = new Map();
  for (const segment of body.colliders.segments) {
    if (!fingers.test(segment.bone)) continue;
    for (const shape of segment.shapes)
      if (!pairs.has(shape))
        pairs.set(shape, [
          AutoMovieGeometryPhysics.preparePhysicalShapePairDistance(shape, rod),
          AutoMovieGeometryPhysics.preparePhysicalShapePairDistance(shape, support),
        ]);
  }
  return (seconds: number): void => {
    const prop: IAutoMovieRigidTransform = propAt(seconds);
    const bones: IAutoMovieResolvedBones = bonesAt(seconds);
    const head: IAutoMovieResolvedBone = bones[headIndex]!;
    assert(
      AutoMovieGeometryVector3.distance(
        AutoMovieGeometryVector3.add(
          prop.position,
          AutoMovieGeometryQuaternion.rotateVector(prop.rotation, screen),
        ),
        AutoMovieGeometryVector3.add(
          head.worldPosition,
          AutoMovieGeometryQuaternion.rotateVector(head.worldRotation, nose.point),
        ),
      ) <= skin,
      "the viewfinder reaches the nose bridge",
    );
    let gripGap: number = Infinity;
    let supportGap: number = Infinity;
    let oppositeGap: number = Infinity;
    for (const part of place(bones)) {
      if (!fingers.test(part.bone)) continue;
      const right: boolean = part.bone.startsWith("right");
      for (const shape of part.shapes) {
        const [toRod, toSupport] = pairs.get(shape)!;
        if (right) {
          gripGap = toRod(part.pose, prop, gripGap);
          oppositeGap = toSupport(part.pose, prop, oppositeGap);
        } else {
          supportGap = toSupport(part.pose, prop, supportGap);
          oppositeGap = toRod(part.pose, prop, oppositeGap);
        }
      }
    }
    assert(Math.abs(gripGap) <= skin, "the right hand closes on the grip rod");
    assert(Math.abs(supportGap) <= skin, "the left hand braces the outer underside");
    assert(oppositeGap > skin, "both hands miss the opposite contact site");
  };
}
