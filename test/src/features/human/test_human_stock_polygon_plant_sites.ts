import {
  AutoMovieEngineHumanoidJointAxes,
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import { AutoMovieHumanCanonicalBody } from "@automovie/human";
import type {
  IAutoMovieHumanCanonicalBody,
  IAutoMovieHumanParameters,
  IAutoMovieHumanoidSurfaces,
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBox,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../internal/nclose";
import type { IMotionHumanPerson } from "../internal/people/IMotionHumanPerson";
import { MOTION_HUMAN_PEOPLE } from "../internal/people/MOTION_HUMAN_PEOPLE";
import { vclose } from "../internal/vclose";

/**
 * Stock plant sites follow their own foot hull and the simulation sole has a
 * separate bearing plane.
 *
 * Scenarios:
 *
 * 1. Equal feet retain exact mirrored site coordinates.
 * 2. Increasing only the left length moves its own sites. Each site follows
 *    the specified neutral hull extremum or the toe joint of that side.
 * 3. Each simulation sole touches the heel and forefoot hulls from below.
 * 4. Isolated toe dorsiflexion carries the toe site about its own joint and
 *    leaves the ankle's sole site fixed.
 */
export function test_human_stock_polygon_plant_sites(): void {
  const source: IMotionHumanPerson = MOTION_HUMAN_PEOPLE["m-average"];
  const params: IAutoMovieHumanParameters = structuredClone(source.params);
  const options: IAutoMovieHumanCanonicalBody.IPrepareOptions = {
    id: "stock-plant-sites",
    mass: source.mass,
  };
  const symmetric: IAutoMovieHumanCanonicalBody.IBody =
    AutoMovieHumanCanonicalBody.prepare(params, options);
  const symmetricSites: IAutoMovieHumanoidSurfaces.ISurfaces =
    AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfaces(
      symmetric.skeleton,
      symmetric.profile,
    );
  params.extremities!.feet!.left.footLength += 30;
  const asymmetric: IAutoMovieHumanCanonicalBody.IBody =
    AutoMovieHumanCanonicalBody.prepare(params, options);
  const asymmetricSites: IAutoMovieHumanoidSurfaces.ISurfaces =
    AutoMovieEngineKinematics.resolveAutoMovieHumanoidSurfaces(
      asymmetric.skeleton,
      asymmetric.profile,
    );
  const symmetricLeft: IAutoMovieVector3 = symmetricSites.sockets.toeLeft.point;
  const symmetricRight: IAutoMovieVector3 = symmetricSites.sockets.toeRight.point;
  TestValidator.predicate(
    "symmetric toe frames retain bit-exact reflection",
    Object.is(symmetricLeft.x, -symmetricRight.x) &&
      Object.is(symmetricLeft.y, symmetricRight.y) &&
      Object.is(symmetricLeft.z, symmetricRight.z),
  );
  TestValidator.predicate(
    "the unaffected right toe and heel keep their local sites",
    vclose(asymmetricSites.sockets.toeRight.point, symmetricRight, TOLERANCE) &&
      vclose(
        asymmetricSites.sockets.heelRight.point,
        symmetricSites.sockets.heelRight.point,
        TOLERANCE,
      ),
  );

  for (const [side, suffix] of [
    ["left", "Left"],
    ["right", "Right"],
  ] as const) {
    const foot: IAutoMoviePhysicalSegment = asymmetric.profile.segments.find(
      (segment: IAutoMoviePhysicalSegment): boolean =>
        segment.bone === `${side}Foot`,
    )!;
    const toes: IAutoMoviePhysicalSegment = asymmetric.profile.segments.find(
      (segment: IAutoMoviePhysicalSegment): boolean =>
        segment.bone === `${side}Toes`,
    )!;
    const heelPoints: IAutoMovieVector3[] = hullPoints(foot, `${side}Subtalar`);
    const forePoints: IAutoMovieVector3[] = hullPoints(foot, `${side}Midfoot`);
    const footPoints: IAutoMovieVector3[] = [...heelPoints, ...forePoints];
    const toePoints: IAutoMovieVector3[] = hullPoints(toes);
    const back: number = Math.min(...footPoints.map((p): number => p.z));
    const front: number = Math.max(...toePoints.map((p): number => p.z));
    const floor: number = Math.min(...footPoints.map((p): number => p.y));
    const ankle: IAutoMovieVector3 = foot.neutral.position;
    const toeJoint: IAutoMovieVector3 = toes.neutral.position;
    for (const [site, world, origin, carrier] of [
      ["heel", { x: ankle.x, y: floor, z: back }, ankle, foot.bone],
      ["ball", { x: toeJoint.x, y: floor, z: toeJoint.z }, ankle, foot.bone],
      ["toe", { x: ankle.x, y: floor, z: front }, toeJoint, toes.bone],
      [
        "sole",
        { x: ankle.x, y: floor, z: (back + front) / 2 },
        ankle,
        foot.bone,
      ],
    ] as const) {
      const frame: IAutoMovieHumanoidSurfaces.IFrame =
        asymmetricSites.sockets[`${site}${suffix}`];
      TestValidator.predicate(
        `${side} ${site} follows its own hull and carrier`,
        frame.bone === carrier &&
          vclose(
            frame.point,
            AutoMovieEngineVector3.subtract(world, origin),
            TOLERANCE,
          ),
      );
    }
    for (const site of ["heel", "sole"] as const) {
      const name = `${site}${suffix}` as const;
      TestValidator.predicate(
        `${side} ${site} region agrees with its socket`,
        vclose(
          asymmetricSites.regions[name].point,
          asymmetricSites.sockets[name].point,
          TOLERANCE,
        ),
      );
    }
    const bearing: IAutoMoviePhysicalShapeBox | undefined =
      foot.contactShapes?.find(
        (shape: IAutoMoviePhysicalShape): shape is IAutoMoviePhysicalShapeBox =>
          shape.kind === "box",
      );
    if (bearing === undefined) throw new Error(`Missing ${side} simulation sole`);
    TestValidator.predicate(
      `${side} simulation box is distinct from the site hulls`,
      foot.shapes.every((shape): boolean => shape.id !== bearing.id) &&
        bearing.halfExtents.x > 0 &&
        bearing.halfExtents.z > 0,
    );
    const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      bearing.transform.rotation,
      { x: 0, y: 1, z: 0 },
    );
    const base: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      ankle,
      AutoMovieEngineVector3.subtract(
        bearing.transform.position,
        AutoMovieEngineVector3.scale(normal, bearing.halfExtents.y),
      ),
    );
    function lowest(points: readonly IAutoMovieVector3[]): number {
      return Math.min(
        ...points.map((point: IAutoMovieVector3): number =>
          AutoMovieEngineVector3.dot(
            AutoMovieEngineVector3.subtract(point, base),
            normal,
          ),
        ),
      );
    }
    TestValidator.predicate(
      `${side} bearing plane supports both hulls without cutting them`,
      normal.y > 0 &&
        nclose(lowest(heelPoints), 0, TOLERANCE) &&
        nclose(lowest(forePoints), 0, TOLERANCE),
    );
  }
  TestValidator.predicate(
    "asymmetric stock feet have distinct ankle-local plant spans",
    Math.abs(
      asymmetricSites.sockets.soleLeft.point.z -
        asymmetricSites.sockets.soleRight.point.z,
    ) > 0.001,
  );
  checkToeFlexion(asymmetric, asymmetricSites.sockets);
}

/** Read the actual physical vertices from the two neutral transforms. */
function hullPoints(
  segment: IAutoMoviePhysicalSegment,
  module?: string,
): IAutoMovieVector3[] {
  const place = AutoMovieEngineRigidTransform.prepareCompose(segment.neutral);
  return segment.shapes.flatMap((shape: IAutoMoviePhysicalShape): IAutoMovieVector3[] => {
    if (
      shape.kind !== "hull" ||
      (module !== undefined && shape.id !== module && !shape.id.startsWith(`${module}.`))
    ) return [];
    return shape.points.map(AutoMovieEngineRigidTransform.preparePoint(place(shape.transform)));
  });
}

/** The stock positive toe flexion axis is canonical −X. */
function checkToeFlexion(
  body: IAutoMovieHumanCanonicalBody.IBody,
  sockets: IAutoMovieHumanoidSurfaces.ISurfaces["sockets"],
): void {
  const flexion: number = 18;
  const resolved: IAutoMovieResolvedBone[] = AutoMovieEngineKinematics.prepareResolvePose(
    body.skeleton,
    AutoMovieEngineHumanoidJointAxes,
    AutoMovieEngineHumanoidRestFrame,
  )({
    skeleton: body.skeleton.id,
    root: null,
    joints: [{ bone: "leftToes", flexion, abduction: null, twist: null }],
  });
  const toeBone: IAutoMovieResolvedBone = resolved.find(
    (bone): boolean => bone.bone === "leftToes",
  )!;
  const footBone: IAutoMovieResolvedBone = resolved.find(
    (bone): boolean => bone.bone === "leftFoot",
  )!;
  const toe: IAutoMovieVector3 = sockets.toeLeft.point;
  const cosine: number = Math.cos((flexion * Math.PI) / 180);
  const sine: number = Math.sin((flexion * Math.PI) / 180);
  const moved: IAutoMovieVector3 = AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(sockets.toeLeft)(
    toeBone,
  );
  const sole: IAutoMovieVector3 = AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(sockets.soleLeft)(
    footBone,
  );
  TestValidator.predicate(
    "toe flexion raises the toe site about its joint and preserves the sole",
    vclose(moved, AutoMovieEngineVector3.add(toeBone.worldPosition, {
      x: toe.x,
      y: cosine * toe.y + sine * toe.z,
      z: -sine * toe.y + cosine * toe.z,
    }), TOLERANCE) &&
      vclose(sole, AutoMovieEngineVector3.add(footBone.worldPosition, sockets.soleLeft.point), TOLERANCE),
  );
}

/** One nanometre allows double-precision rigid placements and hull coordinates. */
const TOLERANCE: number = 1e-9;
