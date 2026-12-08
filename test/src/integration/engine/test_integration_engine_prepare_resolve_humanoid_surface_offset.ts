import type {
  IAutoMovieBone,
  IAutoMoviePhysicalSegment,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";

import { prepareResolveHumanoidSurfaceOffset } from "../../../../packages/engine/src/internal/humanoid-surfaces/prepareResolveHumanoidSurfaceOffset";
import type { IHumanFixture } from "../../internal/engine/fixtures/IHumanFixture";
import { humanFixture } from "../../internal/human/fixtures/humanFixture";

// A horizontal shift of the whole rig and every collider, metres.
const OFFSET: IAutoMovieVector3 = { x: 0.5, y: 0, z: -0.3 };

/**
 * Verify rayed humanoid surface offset resolution stays shift-invariant,
 * responds to tangent offsets, and refuses non-rayed regions.
 */
export function test_integration_engine_prepare_resolve_humanoid_surface_offset(): void {
  const rig = humanFixture.rig("m-average");

  // Places a rayed region's offset point in its station bone's frame, unmoved by a horizontal shift.
  {
    const moved = shifted(rig);
    for (const region of [
      "forehead",
      "sternum",
      "chestLeft",
      "kneeRight",
    ] as const) {
      const here = prepareResolveHumanoidSurfaceOffset(
        rig.skeleton,
        rig.profile,
        region,
      );
      const there = prepareResolveHumanoidSurfaceOffset(
        moved.skeleton,
        moved.profile,
        region,
      );
      for (const tangent of [
        { up: 0, out: 0 },
        { up: 0.02, out: -0.01 },
      ]) {
        const a = here(tangent);
        const b = there(tangent);
        assert.equal(b.bone, a.bone, region);
        close(b.point, a.point, region);
        close(b.normal, a.normal, region);
        assert.ok(
          Math.abs(Math.hypot(a.normal.x, a.normal.y, a.normal.z) - 1) <= 1e-9,
          region,
        );
      }
    }
  }

  // Moves the point with the tangent offset.
  {
    const offset = prepareResolveHumanoidSurfaceOffset(
      rig.skeleton,
      rig.profile,
      "sternum",
    );
    const centre = offset({ up: 0, out: 0 }).point;
    const raised = offset({ up: 0.03, out: 0 }).point;
    assert.ok(
      Math.hypot(raised.x - centre.x, raised.y - centre.y, raised.z - centre.z) >
        0.01,
    );
  }

  // Refuses a region that no ray places.
  assert.throws(
    () =>
      prepareResolveHumanoidSurfaceOffset(
        rig.skeleton,
        rig.profile,
        "palmLeft",
      ),
    /The region palmLeft is not placed by a ray/,
  );
}

function shifted({
  skeleton,
  profile,
}: Pick<IHumanFixture, "skeleton" | "profile">): Pick<
  IHumanFixture,
  "skeleton" | "profile"
> {
  const plus = (v: IAutoMovieVector3): IAutoMovieVector3 => ({
    x: v.x + OFFSET.x,
    y: v.y + OFFSET.y,
    z: v.z + OFFSET.z,
  });
  return {
    skeleton: {
      ...skeleton,
      bones: skeleton.bones.map((bone: IAutoMovieBone): IAutoMovieBone =>
        bone.parent === null
          ? {
              ...bone,
              rest: { ...bone.rest, translation: plus(bone.rest.translation) },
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
            position: plus(segment.neutral.position),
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
