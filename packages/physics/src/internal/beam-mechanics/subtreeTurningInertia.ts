import {
  AutoMovieGeometryMath,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieRigMass,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMoviePhysicsBeamMechanics } from "../../services/AutoMoviePhysicsBeamMechanics";

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

const IDENTITY: IAutoMovieRigidTransform = {
  position: ZERO,
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/**
 * Compute the composite rotational inertia of a link and all links carried by
 * it through the joint tree about an axis passing through the link's origin.
 *
 * Rotates the axis into each carried link's frame to project its inertia
 * tensor and applies the parallel-axis theorem from the link's origin to each
 * carried centre of mass. Returns `null` when `axis` is zero or non-finite, or
 * when any link in the carried subtree has no stated mass (`mass === null` or
 * absent) or non-finite/negative mass properties.
 *
 * @reference Goldstein, Poole and Safko, Classical Mechanics, 3rd ed.,
 *   Addison-Wesley, 2002, Ch. 5: inertia tensor projection and the
 *   parallel-axis theorem.
 */
export function subtreeTurningInertia(
  props: AutoMoviePhysicsBeamMechanics.ISubtreeInertiaProps,
): number | null {
  const axisLength: number = AutoMovieGeometryMath.hypot(
    props.axis.x,
    props.axis.y,
    props.axis.z,
  );
  if (!(axisLength > 0) || !Number.isFinite(axisLength)) return null;
  const unitAxis: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
    props.axis,
    1 / axisLength,
  );

  const childrenByParent: Map<
    string,
    AutoMoviePhysicsBeamMechanics.IJointEdge[]
  > = new Map();
  for (const joint of props.joints) {
    const existing: AutoMoviePhysicsBeamMechanics.IJointEdge[] | undefined =
      childrenByParent.get(joint.parent);
    if (existing !== undefined) existing.push(joint);
    else childrenByParent.set(joint.parent, [joint]);
  }

  const frames: Map<string, IAutoMovieRigidTransform> = new Map([
    [props.link, IDENTITY],
  ]);
  const queue: string[] = [props.link];
  for (let head: number = 0; head < queue.length; ++head) {
    const current: string = queue[head]!;
    const parentFrame: IAutoMovieRigidTransform = frames.get(current)!;
    const outgoing: readonly AutoMoviePhysicsBeamMechanics.IJointEdge[] | undefined =
      childrenByParent.get(current);
    if (outgoing === undefined) continue;
    const compose: (
      child: IAutoMovieRigidTransform,
    ) => IAutoMovieRigidTransform =
      AutoMovieGeometryRigidTransform.prepareCompose(parentFrame);
    for (const joint of outgoing) {
      if (frames.has(joint.child)) continue;
      frames.set(joint.child, compose(joint.frame));
      queue.push(joint.child);
    }
  }

  const masses: Map<string, IAutoMovieRigMass | null> = new Map(
    props.links.map((entry): readonly [string, IAutoMovieRigMass | null] => [
      entry.id,
      entry.mass,
    ]),
  );

  let sum: number = 0;
  for (const [id, frame] of frames) {
    const mass: IAutoMovieRigMass | null = masses.get(id) ?? null;
    if (mass === null || !isValidMass(mass)) return null;
    const back: IAutoMovieRigidTransform =
      AutoMovieGeometryRigidTransform.inverse({
        position: ZERO,
        rotation: frame.rotation,
      });
    const { x, y, z }: IAutoMovieVector3 =
      AutoMovieGeometryRigidTransform.preparePoint(back)(unitAxis);
    const { moments, products } = mass;
    const arm: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(
      unitAxis,
      AutoMovieGeometryRigidTransform.preparePoint(frame)(mass.centre),
    );
    const term: number =
      moments.x * x * x +
      moments.y * y * y +
      moments.z * z * z +
      2 * (products.x * y * z + products.y * z * x + products.z * x * y) +
      mass.mass * AutoMovieGeometryVector3.dot(arm, arm);
    if (!Number.isFinite(term) || term < 0) return null;
    sum += term;
  }
  return Number.isFinite(sum) && sum >= 0 ? sum : null;
}

function isValidMass(mass: IAutoMovieRigMass): boolean {
  const { centre, moments, products } = mass;
  return (
    Number.isFinite(mass.mass) &&
    mass.mass >= 0 &&
    Number.isFinite(centre.x) &&
    Number.isFinite(centre.y) &&
    Number.isFinite(centre.z) &&
    Number.isFinite(moments.x) &&
    moments.x >= 0 &&
    Number.isFinite(moments.y) &&
    moments.y >= 0 &&
    Number.isFinite(moments.z) &&
    moments.z >= 0 &&
    Number.isFinite(products.x) &&
    Number.isFinite(products.y) &&
    Number.isFinite(products.z)
  );
}
