import type {
  IAutoMovieCamera,
  IAutoMovieClip,
  IAutoMovieDeliveryCrop,
  IAutoMovieShotContractSubjectReader,
  IAutoMovieSubjectBox,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { realizeShotCameraOutcome } from "../../../../../packages/engine/src/film/internal/realizeShotCameraOutcome";
import { nclose } from "../../internal/nclose";
import { qclose } from "../../internal/qclose";
import { vclose } from "../../internal/vclose";

/**
 * Integer clip positions at the midpoint and identity projection give exact
 * binary64 depths.
 */
const EXACT_PLACEMENT_TOLERANCE: number = 0;

/** The staged camera: at (0, 0, 10) looking down -Z, a 50° vertical field. */
const CAMERA: IAutoMovieCamera = {
  id: "cam",
  transform: {
    translation: { x: 0, y: 0, z: 10 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  },
  fovY: 50,
  near: 0.1,
  far: 100,
  depthPrecision: { minimumDepthBits: 24, maximumStepMeters: 100 },
};

/**
 * At one shot second, `prepareRealizeShotCameraOutcome` counts subjects
 * with resolved placements and subjects whose world boxes the camera's
 * frustum holds. It measures depth precision over the combined range of
 * those boxes and, for a moving camera, records the placement it sampled.
 * The shot contract supplies the required subjects.
 *
 * Subjects: `crate`, a box x, y ±0.5, z ±2 at the origin; `canopy`, the same
 * footprint lifted to 8–12 m, out of a level camera's ±tan 25° × 10 ≈ ±4.7 m;
 * `ghost`, which resolves to no placement.
 *
 * Scenarios:
 *
 * 1. The locked-off camera holds `crate`, whose corners lie 8 to 12 m deep, and
 *    passes with no placement recorded.
 * 2. A move to z = 20 over 2 s puts the camera at z = 15 at 1 s: the recorded
 *    placement is that position, and the crate now lies 13 to 17 m deep.
 * 3. `canopy` resolves but is not held: 1 resolved, 0 readable, failed.
 * 4. `ghost` resolves to nothing: 0 resolved, failed.
 * 5. A missing camera, or no raster, fails with no subject resolved.
 * 6. The box also fails when its far side clips or the depth grid is too coarse,
 *    though some of the box remains within the frustum in either case.
 * 7. A boxing failure between two readable subjects leaves their combined depth
 *    range intact and counts its resolved placement.
 * 8. The left delivery crop excludes a box on the right without discarding
 *    its depth range. The grade reads the crop once for each box it measures.
 * 9. An inverted crop leaves the resolved box unreadable and the depth range
 *    unmeasured.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios identify live versus locked camera geometry, required-subject placement, frustum and depth outcomes and the remaining combined range after a box failure.
 * @evidence contracts/development/testing.md#behavioral-verification The test evaluates the shot camera outcome at prepared instants, compares placement, counts and refusals, and observes delivery crop reads with and without measured boxes.
 * @evidence contracts/development/testing.md#independent-expectations The crate spans eight through twelve metres from the staged camera and thirteen through seventeen when the camera reaches z = 15. The side box is wholly to the camera's right, outside a left-half crop, and extends the measured range to seven through fourteen metres. The supplied clip and bit limits independently refuse inadequate depth.
 */
export function test_engine_film_realize_shot_camera_outcome(): void {
  function box(lift: number): IAutoMovieSubjectBox {
    return {
      min: { x: -0.5, y: -0.5 + lift, z: -2 },
      max: { x: 0.5, y: 0.5 + lift, z: 2 },
    };
  }
  function subjectBox(subject: string): IAutoMovieSubjectBox {
    if (subject === "unboxed") throw new Error("the subject has no box");
    const bounds: IAutoMovieSubjectBox = box(subject === "canopy" ? 10 : 0);
    if (subject === "near")
      return {
        min: { ...bounds.min, z: 3 },
        max: { ...bounds.max, z: 4 },
      };
    if (subject === "far")
      return {
        min: { ...bounds.min, z: -3 },
        max: { ...bounds.max, z: -2 },
      };
    if (subject === "side")
      return {
        min: { ...bounds.min, x: 3.5, z: -4 },
        max: { ...bounds.max, x: 4.5, z: 3 },
      };
    return bounds;
  }

  function prepareSubjects(
    subjects: readonly string[],
  ): ReturnType<IAutoMovieShotContractSubjectReader["prepareCameraSubjects"]> {
    const readers = subjects.map(
      (subject: string): IAutoMovieShotContractSubjectReader.ICameraSubject =>
        () => {
          if (subject === "ghost") throw new Error("ghost is not staged");
          return () => subjectBox(subject);
        },
    );
    return () => readers;
  }
  const move: IAutoMovieClip = {
    id: "move",
    name: null,
    duration: 2,
    loop: "none",
    tracks: [
      {
        channel: { kind: "node", node: "cam", path: "translation" },
        times: [0, 2],
        values: [0, 0, 10, 0, 0, 20],
        interpolation: "linear",
      },
    ],
  };
  function grade(
    subjects: string[],
    input: Partial<realizeShotCameraOutcome.IInput> = {},
    time: number = 1,
  ): realizeShotCameraOutcome.IOutcome {
    return realizeShotCameraOutcome.prepareRealizeShotCameraOutcome(
      {
        requiredSubjects: subjects,
        cameras: [CAMERA],
        camera: "cam",
        cameraMotion: null,
        frameFormat: { width: 1920, height: 1080 },
        ...input,
      },
      () => prepareSubjects(subjects),
    )(time);
  }

  const still: realizeShotCameraOutcome.IOutcome = grade(["crate"]);
  TestValidator.predicate(
    "a locked-off camera holds the crate 8 to 12 m deep",
    still.passed &&
      still.placement === undefined &&
      still.resolvedSubjects === 1 &&
      still.readableSubjects === 1 &&
      nclose(
        still.depthPrecision.requiredNear ?? Number.NaN,
        8,
        EXACT_PLACEMENT_TOLERANCE,
      ) &&
      nclose(
        still.depthPrecision.requiredFar ?? Number.NaN,
        12,
        EXACT_PLACEMENT_TOLERANCE,
      ),
  );

  const moving: realizeShotCameraOutcome.IOutcome = grade(["crate"], {
    cameraMotion: move,
  });
  TestValidator.predicate(
    "a moving camera records where it measured from",
    moving.passed &&
      moving.placement !== undefined &&
      vclose(
        moving.placement.position,
        { x: 0, y: 0, z: 15 },
        EXACT_PLACEMENT_TOLERANCE,
      ) &&
      qclose(
        moving.placement.rotation,
        CAMERA.transform.rotation,
        EXACT_PLACEMENT_TOLERANCE,
      ) &&
      nclose(
        moving.depthPrecision.requiredNear ?? Number.NaN,
        13,
        EXACT_PLACEMENT_TOLERANCE,
      ) &&
      nclose(
        moving.depthPrecision.requiredFar ?? Number.NaN,
        17,
        EXACT_PLACEMENT_TOLERANCE,
      ),
  );

  TestValidator.equals(
    "unheld, unresolved and ungraded subjects fail",
    [
      grade(["canopy"]),
      grade(["ghost"]),
      grade(["crate"], { camera: "missing" }),
      grade(["crate"], { frameFormat: undefined }),
    ].map((outcome: realizeShotCameraOutcome.IOutcome) => [
      outcome.resolvedSubjects,
      outcome.readableSubjects,
      outcome.passed,
    ]),
    [
      [1, 0, false],
      [0, 0, false],
      [0, 0, false],
      [0, 0, false],
    ],
  );

  const clipped: realizeShotCameraOutcome.IOutcome = grade(["crate"], {
    cameras: [{ ...CAMERA, far: 10 }],
  });
  const coarse: realizeShotCameraOutcome.IOutcome = grade(["crate"], {
    cameras: [
      {
        ...CAMERA,
        depthPrecision: { minimumDepthBits: 8, maximumStepMeters: 0.01 },
      },
    ],
  });
  TestValidator.equals(
    "each readable box still needs its full depth range and precision",
    [clipped, coarse].map((outcome: realizeShotCameraOutcome.IOutcome) => [
      outcome.readableSubjects,
      outcome.depthPrecision.status,
      outcome.passed,
    ]),
    [
      [1, "outside-clipping-range", false],
      [1, "insufficient-precision", false],
    ],
  );
  const mixture: realizeShotCameraOutcome.IOutcome = grade([
    "near",
    "unboxed",
    "far",
  ]);
  TestValidator.predicate(
    "both boxed subjects contribute depth and the unboxed placement still counts",
    mixture.requiredSubjects === 3 &&
      mixture.resolvedSubjects === 3 &&
      mixture.readableSubjects === 2 &&
      mixture.passed === false &&
      nclose(mixture.depthPrecision.requiredNear ?? Number.NaN, 6, 0) &&
      nclose(mixture.depthPrecision.requiredFar ?? Number.NaN, 13, 0),
  );

  let cropReads: number = 0;
  const frameFormat: NonNullable<realizeShotCameraOutcome.IInput["frameFormat"]> = {
    width: 1920,
    height: 1080,
    get crop(): IAutoMovieDeliveryCrop {
      ++cropReads;
      return { left: 0, right: 0.5, top: 0, bottom: 1 };
    },
  };
  grade(["ghost", "unboxed"], { frameFormat });
  TestValidator.equals(
    "a subject without a box does not need the crop",
    cropReads,
    0,
  );
  const cropped: realizeShotCameraOutcome.IOutcome = grade(["crate", "side"], {
    frameFormat,
  });
  TestValidator.predicate(
    "the crop excludes the side box but the depth report still measures it",
    cropped.resolvedSubjects === 2 &&
      cropped.readableSubjects === 1 &&
      cropped.passed === false &&
      nclose(cropped.depthPrecision.requiredNear ?? Number.NaN, 7, 0) &&
      nclose(cropped.depthPrecision.requiredFar ?? Number.NaN, 14, 0),
  );
  TestValidator.equals(
    "the delivery crop is read once per boxed subject",
    cropReads,
    2,
  );

  const invalidCrop: realizeShotCameraOutcome.IOutcome = grade(["crate"], {
    frameFormat: {
      width: 1920,
      height: 1080,
      crop: { left: 0.8, right: 0.2, top: 0, bottom: 1 },
    },
  });
  TestValidator.predicate(
    "an inverted crop leaves placement resolved and its depth unmeasured",
    invalidCrop.resolvedSubjects === 1 &&
      invalidCrop.readableSubjects === 0 &&
      invalidCrop.depthPrecision.status === "invalid" &&
      invalidCrop.depthPrecision.requiredNear === Number.POSITIVE_INFINITY &&
      invalidCrop.depthPrecision.requiredFar === Number.NEGATIVE_INFINITY &&
      invalidCrop.passed === false,
  );
}
