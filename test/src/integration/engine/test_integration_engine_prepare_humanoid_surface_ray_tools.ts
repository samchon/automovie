import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMoviePhysicalSegment,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";

import { prepareHumanoidSurfaceRayTools } from "../../../../packages/engine/src/internal/humanoid-surfaces/prepareHumanoidSurfaceRayTools";
import type { IHumanFixture } from "../../internal/engine/fixtures/IHumanFixture";
import { humanFixture } from "../../internal/human/fixtures/humanFixture";

// A horizontal shift of the whole rig and every collider, metres.
const OFFSET: IAutoMovieVector3 = { x: 0.5, y: 0, z: -0.3 };

function shifted({
  skeleton,
  profile,
}: Pick<IHumanFixture, "skeleton" | "profile">): Pick<
  IHumanFixture,
  "skeleton" | "profile"
> {
  return {
    skeleton: {
      ...skeleton,
      bones: skeleton.bones.map((bone: IAutoMovieBone): IAutoMovieBone =>
        bone.parent === null
          ? {
              ...bone,
              rest: {
                ...bone.rest,
                translation: {
                  x: bone.rest.translation.x + OFFSET.x,
                  y: bone.rest.translation.y + OFFSET.y,
                  z: bone.rest.translation.z + OFFSET.z,
                },
              },
            }
          : bone,
      ),
    },
    profile: {
      ...profile,
      segments: profile.segments.map(
        (segment: IAutoMoviePhysicalSegment): IAutoMoviePhysicalSegment => ({
          ...segment,
          neutral: {
            ...segment.neutral,
            position: {
              x: segment.neutral.position.x + OFFSET.x,
              y: segment.neutral.position.y + OFFSET.y,
              z: segment.neutral.position.z + OFFSET.z,
            },
          },
        }),
      ),
    },
  };
}

function close(
  actual: IAutoMovieVector3,
  expected: IAutoMovieVector3,
  label: string,
): void {
  for (const axis of ["x", "y", "z"] as const)
    assert.ok(
      Math.abs(actual[axis] - expected[axis]) <= 1e-9,
      `${label}.${axis}: received ${actual[axis]}, expected ${expected[axis]}`,
    );
}

function plus(a: IAutoMovieVector3, b: IAutoMovieVector3): IAutoMovieVector3 {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
}

/**
 * Verify humanoid surface ray tools carry resolved bones, collider hits and
 * local frames cleanly under a horizontal rig shift.
 */
export function test_integration_engine_prepare_humanoid_surface_ray_tools(): void {
  const rig = humanFixture.rig("m-average");
  const rays = prepareHumanoidSurfaceRayTools(rig.skeleton, rig.profile);
  const moved = prepareHumanoidSurfaceRayTools(
    shifted(rig).skeleton,
    shifted(rig).profile,
  );
  const BONES: AutoMovieHumanoidBone[] = [
    "hips",
    "chest",
    "head",
    "leftUpperArm",
    "rightLowerLeg",
  ];

  // Carries the resolved bones and their bounds with a horizontal shift.
  for (const bone of BONES) {
    close(
      moved.at(bone).worldPosition,
      plus(rays.at(bone).worldPosition, OFFSET),
      bone,
    );
    close(moved.bounds(bone).min, plus(rays.bounds(bone).min, OFFSET), bone);
  }

  // Leaves each bone's collider surface along a ray, and finds the same surface after the shift.
  {
    const ahead: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
    for (const bone of BONES) {
      const origin: IAutoMovieVector3 = rays.at(bone).worldPosition;
      const hit = rays.surface(bone, origin, ahead);
      assert.ok(
        Math.abs(Math.hypot(hit.normal.x, hit.normal.y, hit.normal.z) - 1) <=
          1e-9,
        bone,
      );
      const again = moved.surface(bone, plus(origin, OFFSET), ahead);
      close(again.point, plus(hit.point, OFFSET), bone);
    }
  }

  // Expresses a world point in a bone's frame the same way after the shift.
  {
    const origin: IAutoMovieVector3 = rays.at("head").worldPosition;
    const hit = rays.surface("head", origin, { x: 0, y: 1, z: 0 });
    const local = rays.local("head", hit.point, hit.normal);
    const again = moved.local("head", plus(hit.point, OFFSET), hit.normal);
    assert.equal(local.bone, "head");
    close(again.point, local.point, "head");
    close(again.normal, local.normal, "head");
  }
}
