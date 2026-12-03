import {
  AutoMovieEngineKinematics,
  AutoMovieEnginePhysics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import { AutoMovieHumanCanonicalBody } from "@automovie/human";
import type {
  AutoMovieHumanoidRegion,
  IAutoMovieHumanCanonicalBody,
  IAutoMovieHumanoidSurfaces,
  IAutoMoviePhysicalSegment,
  IAutoMoviePose,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../internal/nclose";
import { MOTION_HUMAN_PEOPLE } from "../internal/people/MOTION_HUMAN_PEOPLE";
import { vclose } from "../internal/vclose";

/**
 * Stock head contacts and the intersecting rigid modules share the head pivot.
 *
 * Scenarios:
 *
 * 1. Both average bodies register named facial sites on the head hull and
 *    throat and nape on the neck hull. The cheeks reflect in the median plane.
 * 2. Neutral, 25-degree flexion and isolated yaw keep a common volume just
 *    below the head pivot. The mouth point and normal follow the head.
 * 3. An isolated jaw rotation articulates its joint while the rigid shell and
 *    the mouth site stay attached to the head.
 */
export function test_human_stock_polygon_head_frames(): void {
  for (const name of ["m-average", "f-average"] as const) {
    const source = MOTION_HUMAN_PEOPLE[name];
    const body: IAutoMovieHumanCanonicalBody.IBody =
      AutoMovieHumanCanonicalBody.prepare(source.params, {
        id: name,
        mass: source.mass,
      });
    const head: IAutoMoviePhysicalSegment = body.profile.segments.find(
      (segment: IAutoMoviePhysicalSegment): boolean => segment.bone === "head",
    )!;
    const neck: IAutoMoviePhysicalSegment = body.profile.segments.find(
      (segment: IAutoMoviePhysicalSegment): boolean => segment.bone === "neck",
    )!;
    const headDistance: ReturnType<typeof distanceTo> = distanceTo(head);
    const neckDistance: ReturnType<typeof distanceTo> = distanceTo(neck);
    const { regions }: IAutoMovieHumanoidSurfaces.ISurfaces =
      AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfaces(
        body.skeleton,
        body.profile,
      );
    const headSites: readonly AutoMovieHumanoidRegion[] = [
      "face",
      "nose",
      "mouth",
      "chin",
      "cheekRight",
      "jawRight",
    ];
    for (const site of [...headSites, "throat", "nape"] as const) {
      const frame: IAutoMovieHumanoidSurfaces.IFrame = regions[site];
      const neckSite: boolean = site === "throat" || site === "nape";
      const segment: IAutoMoviePhysicalSegment = neckSite ? neck : head;
      const world: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        segment.neutral.position,
        frame.point,
      );
      const distance: number = (neckSite ? neckDistance : headDistance)(
        segment.neutral,
        world,
      );
      TestValidator.predicate(
        `${name} ${site} has its own carrier and lies on the hull`,
        frame.bone === segment.bone &&
          nclose(distance, 0, TOLERANCE) &&
          nclose(AutoMovieEngineVector3.length(frame.normal), 1, TOLERANCE),
      );
    }
    for (const field of ["point", "normal"] as const) {
      const right: IAutoMovieVector3 = regions.cheekRight[field];
      TestValidator.predicate(
        `${name} cheek ${field} reflects across the median plane`,
        vclose(regions.cheekLeft[field], { ...right, x: -right.x }, TOLERANCE),
      );
    }

    const mouth: IAutoMovieHumanoidSurfaces.IFrame = regions.mouth;
    const mouthAt: ReturnType<
      typeof AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace
    > = AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
      mouth,
    );
    const pivot: IAutoMovieVector3 = head.neutral.position;
    const translation: IAutoMovieVector3 = { x: 0.4, y: -0.2, z: 0.7 };
    const expectedPivot: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      pivot,
      translation,
    );
    const seam: IAutoMovieVector3 = {
      ...expectedPivot,
      y: expectedPivot.y - 0.002,
    };
    for (const [bone, flexion, twist] of [
      ["head", 0, 0],
      ["head", 25, 0],
      ["head", 0, 30],
      ["jaw", 12, 0],
    ] as const) {
      const pose: IAutoMoviePose = {
        skeleton: name,
        root: {
          translation,
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 1, y: 1, z: 1 },
        },
        joints: [{ bone, flexion, twist, abduction: null }],
      };
      const positions: IAutoMovieHumanCanonicalBody.IPlacement[] =
        AutoMovieHumanCanonicalBody.place(body, pose);
      const posedHead: IAutoMovieHumanCanonicalBody.IPlacement = positions.find(
        (entry): boolean => entry.bone === "head",
      )!;
      const posedNeck: IAutoMovieHumanCanonicalBody.IPlacement = positions.find(
        (entry): boolean => entry.bone === "neck",
      )!;
      const label: string = `${name} ${bone} ${flexion} flexion ${twist} twist`;
      TestValidator.predicate(
        `${label} retains the pivot and keeps a common seam volume`,
        vclose(posedHead.position, expectedPivot, TOLERANCE) &&
          headDistance(posedHead, seam) < -TOLERANCE &&
          neckDistance(posedNeck, seam) < -TOLERANCE,
      );
      const observed: IAutoMovieHumanoidSurfaces.IPlaceResult = mouthAt({
        worldPosition: posedHead.position,
        worldRotation: posedHead.rotation,
      });
      const degrees: number = bone === "jaw" ? 0 : flexion + twist;
      const angle: number = (degrees * Math.PI) / 180;
      const sine: number = Math.sin(angle);
      const cosine: number = Math.cos(angle);
      function turned(p: IAutoMovieVector3): IAutoMovieVector3 {
        return twist === 0
          ? {
              x: p.x,
              y: cosine * p.y - sine * p.z,
              z: sine * p.y + cosine * p.z,
            }
          : {
              x: cosine * p.x + sine * p.z,
              y: p.y,
              z: -sine * p.x + cosine * p.z,
            };
      }
      TestValidator.predicate(
        `${label} carries the mouth in the head frame`,
        vclose(
          observed.point,
          AutoMovieEngineVector3.add(expectedPivot, turned(mouth.point)),
          TOLERANCE,
        ) && vclose(observed.normal, turned(mouth.normal), TOLERANCE),
      );
      if (bone === "jaw") {
        const posedJaw: IAutoMovieHumanCanonicalBody.IPlacement = positions.find(
          (entry): boolean => entry.bone === "jaw",
        )!;
        TestValidator.predicate(
          `${label} moves the jaw joint independently`,
          Math.abs(posedJaw.rotation.x) > 0.05,
        );
      }
    }
  }
}

/** Prepare point-to-union distance for a segment's original colliders. */
function distanceTo(
  segment: IAutoMoviePhysicalSegment,
): (pose: IAutoMovieRigidTransform, point: IAutoMovieVector3) => number {
  const distances: ReturnType<
    typeof AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance
  >[] = segment.shapes.map((shape) =>
    AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance(shape),
  );
  return (pose: IAutoMovieRigidTransform, point: IAutoMovieVector3): number =>
    Math.min(
      ...distances.map((distance): number => distance(pose)(point, point)),
    );
}

/** One nanometre allows the double-precision frame and hull queries. */
const TOLERANCE: number = 1e-9;
