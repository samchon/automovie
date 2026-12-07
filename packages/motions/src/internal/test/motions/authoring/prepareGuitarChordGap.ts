import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMath,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { strict as assert } from "node:assert/strict";

/** Measure the smallest signed gap between the two displayed phalanx chains. */
export function prepareGuitarChordGap(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (pose: IAutoMoviePose) => number {
  const index: readonly ICapsule[] = capsules(`${side}Index`);
  const middle: readonly ICapsule[] = capsules(`${side}Middle`);
  assert(
    index.length > 0 && middle.length > 0,
    "both stopped digits have physical capsule geometry",
  );
  const bones = body.poseResolution.prepareBones(
    [...index, ...middle].map(({ bone }) => bone),
  );
  return (pose: IAutoMoviePose): number => {
    const placed: IAutoMovieResolvedBones = bones.map(pose);
    const a: ICapsule[] = index.map((part: ICapsule): ICapsule =>
      placeCapsule(placed, part),
    );
    const b: ICapsule[] = middle.map((part: ICapsule): ICapsule =>
      placeCapsule(placed, part),
    );
    return Math.min(...a.flatMap((first: ICapsule): number[] => b.map((second: ICapsule): number =>
      AutoMovieEngineMath.segmentSegmentDistance(first.start, first.end, second.start, second.end) - first.radius - second.radius,
    )));
  };

  /** Express the ends of each capsule spine in its phalanx frame. */
  function capsules(prefix: string): ICapsule[] {
    return body.colliders.segments.flatMap((segment): ICapsule[] => {
      if (!segment.bone.startsWith(prefix)) return [];
      const local = AutoMovieEngineRigidTransform.prepareCompose({
        position: segment.offset,
        rotation: segment.rotation,
      });
      return segment.shapes.flatMap((shape): ICapsule[] => {
        if (shape.kind !== "capsule") return [];
        const point = AutoMovieEngineRigidTransform.preparePoint(
          local(shape.transform),
        );
        return [
          {
            bone: segment.bone as AutoMovieHumanoidBone,
            radius: shape.radius,
            start: point({ ...ZERO, y: -shape.halfLength }),
            end: point({ ...ZERO, y: shape.halfLength }),
          },
        ];
      });
    });
  }
}

/** Place a capsule spine using the displayed phalanx. */
function placeCapsule(placed: IAutoMovieResolvedBones, capsule: ICapsule): ICapsule {
  const bone = placed[AutoMovieEngineBoneIndex[capsule.bone]]!;
  const point = AutoMovieEngineRigidTransform.preparePoint({
    position: bone.worldPosition,
    rotation: bone.worldRotation,
  });
  return { ...capsule, start: point(capsule.start), end: point(capsule.end) };
}

interface ICapsule {
  bone: AutoMovieHumanoidBone;
  radius: number;
  start: IAutoMovieVector3;
  end: IAutoMovieVector3;
}

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
