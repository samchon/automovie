import type {
  IAutoMovieBone,
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalSegment,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";

import { measureHumanoidBody } from "../../../../packages/engine/src/internal/humanoid-body-measure/measureHumanoidBody";
import { measureHumanoidBodyWithSurfaces } from "../../../../packages/engine/src/internal/humanoid-body-measure/measureHumanoidBodyWithSurfaces";
import { resolveHumanoidSurfaces } from "../../../../packages/engine/src/internal/humanoid-surfaces/resolveHumanoidSurfaces";
import type { IHumanFixture } from "../../internal/engine/fixtures/IHumanFixture";
import { humanFixture } from "../../internal/human/fixtures/humanFixture";

const OFFSET: IAutoMovieVector3 = { x: 0.4, y: 0, z: -0.25 };

/**
 * Verify combined humanoid body measurement and surface resolution keep
 * shift-invariant heights/normals and reuse neutral collider bounds once.
 */
export function test_integration_engine_measure_humanoid_body_with_surfaces(): void {
  const rig = humanFixture.rig("m-average");

  // Returns ordered anatomical heights and unit surface normals invariant under horizontal shift.
  {
    const baseline = measureHumanoidBodyWithSurfaces(rig.skeleton, rig.profile);
    const heights: number[] = [
      baseline.measure.ankleHeight,
      baseline.measure.hipHeight,
      baseline.measure.chestHeight,
      baseline.measure.shoulderHeight,
      baseline.measure.eyeHeight,
      baseline.measure.stature,
    ];
    for (let i = 1; i < heights.length; ++i) {
      assert.ok(heights[i - 1]! < heights[i]!, `height[${i}]`);
    }
    for (const [name, frame] of Object.entries(baseline.surfaces.regions)) {
      assert.ok(
        Math.abs(Math.hypot(frame.normal.x, frame.normal.y, frame.normal.z) - 1) <=
          1e-9,
        name,
      );
    }

    const moved = shifted(rig);
    const again = measureHumanoidBodyWithSurfaces(
      moved.skeleton,
      moved.profile,
    );
    assert.ok(
      Math.abs(again.measure.stature - baseline.measure.stature) <= 1e-9,
    );
    assert.ok(
      Math.abs(
        again.surfaces.regions.sternum.point.z -
          baseline.surfaces.regions.sternum.point.z,
      ) <= 1e-9,
    );
  }

  // Reads neutral collider bounds once across both body measure and surface resolution.
  {
    const countReads = (): {
      profile: IAutoMoviePhysicalProfile;
      reads: () => number;
    } => {
      let shapeReads = 0;
      const segments: IAutoMoviePhysicalSegment[] = rig.profile.segments.map(
        (segment): IAutoMoviePhysicalSegment => {
          const clone: IAutoMoviePhysicalSegment = { ...segment };
          Object.defineProperty(clone, "shapes", {
            enumerable: true,
            get(): IAutoMoviePhysicalSegment["shapes"] {
              shapeReads += 1;
              return segment.shapes;
            },
          });
          return clone;
        },
      );
      return {
        profile: { ...rig.profile, segments },
        reads: () => shapeReads,
      };
    };

    const combinedCounter = countReads();
    const combined = measureHumanoidBodyWithSurfaces(
      rig.skeleton,
      combinedCounter.profile,
    );
    const separateCounter = countReads();
    const separate = {
      measure: measureHumanoidBody(rig.skeleton, separateCounter.profile),
      surfaces: resolveHumanoidSurfaces(rig.skeleton, separateCounter.profile),
    };
    assert.deepEqual(combined, separate);
    assert.equal(
      combinedCounter.reads(),
      separateCounter.reads() - rig.profile.segments.length,
    );
  }
}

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
