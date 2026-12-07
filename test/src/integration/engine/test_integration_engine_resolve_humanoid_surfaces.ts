import type {
  AutoMovieHumanoidRegion,
  AutoMovieHumanoidSocket,
  IAutoMovieBone,
  IAutoMovieHumanoidSurfaces,
  IAutoMoviePhysicalSegment,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";

import { resolveHumanoidSurfaces } from "../../../../packages/engine/src/internal/humanoid-surfaces/resolveHumanoidSurfaces";
import { prepareHumanoidNeutralBounds } from "../../../../packages/engine/src/internal/kinematics/rest-geometry/prepareHumanoidNeutralBounds";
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

/**
 * Verify humanoid surface resolution keeps bone-local frames shift-invariant,
 * produces unit normals, and agrees with precomputed neutral bounds.
 */
export function test_integration_engine_resolve_humanoid_surfaces(): void {
  const rig = humanFixture.rig("m-average");
  const surfaces: IAutoMovieHumanoidSurfaces.ISurfaces =
    resolveHumanoidSurfaces(rig.skeleton, rig.profile);

  // Places every region and socket in bone-local frames that a horizontal shift leaves alone.
  {
    const moved = shifted(rig);
    const again = resolveHumanoidSurfaces(moved.skeleton, moved.profile);
    for (const [name, frame] of Object.entries(surfaces.regions) as [
      AutoMovieHumanoidRegion,
      IAutoMovieHumanoidSurfaces.IFrame,
    ][]) {
      assert.equal(again.regions[name].bone, frame.bone, name);
      close(again.regions[name].point, frame.point, name);
      close(again.regions[name].normal, frame.normal, name);
    }
    for (const [name, frame] of Object.entries(surfaces.sockets) as [
      AutoMovieHumanoidSocket,
      IAutoMovieHumanoidSurfaces.IFrame,
    ][])
      close(again.sockets[name].point, frame.point, name);
  }

  // Gives each region a unit normal.
  for (const [name, frame] of Object.entries(surfaces.regions))
    assert.ok(
      Math.abs(Math.hypot(frame.normal.x, frame.normal.y, frame.normal.z) - 1) <=
        1e-9,
      name,
    );

  // Reads the same surfaces from precomputed neutral bounds.
  assert.deepEqual(
    resolveHumanoidSurfaces(
      rig.skeleton,
      rig.profile,
      prepareHumanoidNeutralBounds(rig.profile),
    ),
    surfaces,
  );
}
