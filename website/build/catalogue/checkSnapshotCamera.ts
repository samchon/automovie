import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanSegment,
  IAutoMoviePhysicalShape,
} from "@automovie/interface";
import assert from "node:assert/strict";

import { prepareHumanColliderPlacement } from "../../../packages/motions/src/posture/internal/prepareHumanColliderPlacement";
import { PlaygroundPerformance } from "../../src/playground/package/PlaygroundPerformance";
import { SceneStatus } from "../../src/scenes/package/SceneStatus";
import { SceneTake } from "../../src/scenes/SceneTake";
import { SCENES_GESTURES } from "../../src/scenes/data/SCENES_GESTURES";

/**
 * Read both hands during both photographs of the maintained Snapshot take. The
 * contact skin and the landmarks retain the physical checks from #3755.
 */
export function checkSnapshotCamera(): void {
  const scene = SCENES_GESTURES.find((entry) => entry.id === "snapshot")!;
  const status: SceneStatus.Status = SceneStatus.of(scene);
  if (status.kind === "waits") {
    console.log(`WAIT ${scene.id}: ${status.missing.join(", ")}`);
    return;
  }
  const composition = SceneTake.apply(scene.composition!, scene.takes[0]!);
  assert.equal(
    composition.objects!.find((object) => object.subject === "camera")!
      .producer,
    "createCamera",
    "Snapshot uses the named camera",
  );
  const { performance } = PlaygroundPerformance.build(composition);
  const photos = performance
    .segments("fay")
    .filter((segment) => segment.name === "photograph");
  assert.equal(photos.length, 2);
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
      checkGripAt(performance, photo, photo.offset + time);
  }
}

/**
 * Measure the named grip sites on the emitted camera and displayed hand
 * surfaces.
 */
function checkGripAt(
  performance: ReturnType<typeof PlaygroundPerformance.build>["performance"],
  photo: IAutoMovieMotionHumanSegment,
  seconds: number,
): void {
  const camera = photo.context.prop("camera").prop;
  const prop = performance.prop("camera")(seconds);
  const body = photo.context.body;
  const bones = performance.bones("fay")(seconds);
  const nose = body.surfaces.regions.noseBridge;
  const head = bones[AutoMovieEngineBoneIndex[nose.bone]]!;
  const screen = camera.affordances!.find(
    (affordance) => affordance.id === "screen",
  )!.frame.translation;
  const skin: number = AutoMovieEngineFilmTolerance.SELF;
  assert(
    AutoMovieEngineVector3.distance(
      AutoMovieEngineVector3.add(
        prop.position,
        AutoMovieEngineQuaternion.rotateVector(prop.rotation, screen),
      ),
      AutoMovieEngineVector3.add(
        head.worldPosition,
        AutoMovieEngineQuaternion.rotateVector(head.worldRotation, nose.point),
      ),
    ) <= skin,
    "the viewfinder reaches the nose bridge",
  );
  const fingers = /^(left|right)(Hand|Thumb|Index|Middle|Ring|Little)/;
  const hands = prepareHumanColliderPlacement(body)(bones).filter((part) =>
    fingers.test(part.bone),
  );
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
  function gap(
    side: "left" | "right",
    target: IAutoMoviePhysicalShape,
  ): number {
    return Math.min(
      ...hands
        .filter((part) => part.bone.startsWith(side))
        .flatMap((part) =>
          part.shapes.map((shape) =>
            AutoMovieEnginePhysics.preparePhysicalShapePairDistance(shape, target)(part.pose, prop),
          ),
        ),
    );
  }
  assert(
    Math.abs(gap("right", rod)) <= skin,
    "the right hand closes on the grip rod",
  );
  assert(
    Math.abs(gap("left", support)) <= skin,
    "the left hand braces the outer underside",
  );
  assert(
    gap("left", rod) > skin && gap("right", support) > skin,
    "both hands miss the opposite contact site",
  );
}
