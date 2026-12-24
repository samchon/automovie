import { AutoMovieGeometryKinematicsJointRotation } from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieAngleRange,
  IAutoMovieJointAxes,
  IAutoMovieModelProducts,
  IAutoMovieResolvedJointAngles,
  IAutoMovieResolvedLink,
  IAutoMovieResolvedRig,
  IAutoMovieRestFrame,
} from "@automovie/interface";
import * as THREE from "three";

import type { IStagedJoint } from "./IStagedJoint";

/** The orders of three turns, from the child to the parent, as a basis states them. */
const ORDERS: ReadonlyMap<string, Pick<IAutoMovieJointAxes, "twistPlacement" | "rotationOrder">> = new Map(
  [
    ["flexion abduction twist", { twistPlacement: "proximal" }],
    ["twist flexion abduction", { twistPlacement: "distal" }],
    ["twist abduction flexion", { rotationOrder: "flexion-abduction-twist" }],
  ],
);

/** A range that decides nothing between two readings of one turn. */
const WHOLE: IAutoMovieAngleRange = { min: -180, max: 180 };

/**
 * Prepare the reading of the three clinical angles of a joint from the frames of
 * a sample.
 *
 * The rig may turn the joint by other coordinates, such as the swing and twist of
 * a ball. The attitude of a link does not depend on them, so the angles are read
 * off it. Of the two readings of a turn the one inside the ranges of the joint
 * counts.
 *
 * @param rest What the rest of the joint is in clinical angles. Absent, it is 0.
 * @returns `null` for a joint that does not turn about these three axes, or that
 *   the rig does not have.
 */
export function prepareStagedAngles(
  rig: Pick<IAutoMovieResolvedRig, "rig" | "links">,
  { id, axes }: IStagedJoint,
  rest?: IAutoMovieRestFrame,
): ((frames: Float64Array) => IAutoMovieResolvedJointAngles) | null {
  const link: number = rig.links.findIndex((one): boolean => one.id === id);
  const bound: IAutoMovieResolvedLink | undefined = rig.links[link];
  const order = ORDERS.get(
    axes.map(({ channel }): string => channel).join(" "),
  );
  if (!bound || bound.parent < 0 || !order) return null;
  const { parent, joint } = bound;
  const by: ReadonlyMap<string, IAutoMovieModelProducts.IAxis> = new Map(
    axes.map((axis) => [axis.channel, axis]),
  );
  const [flexion, abduction, twist] = ["flexion", "abduction", "twist"].map(
    (channel): IAutoMovieModelProducts.IAxis => by.get(channel)!,
  ) as
    [IAutoMovieModelProducts.IAxis, IAutoMovieModelProducts.IAxis, IAutoMovieModelProducts.IAxis];
  const read: (rotation: THREE.Quaternion) => IAutoMovieResolvedJointAngles = AutoMovieGeometryKinematicsJointRotation.prepareDecomposeJointRotation(
    { flexion: flexion.direction, abduction: abduction.direction, twist: twist.direction, ...order },
    rest,
    {
      // The name only labels what is out of range, which nobody reads here.
      bone: id as AutoMovieHumanoidBone,
      constraint: { flexion: rangeOf(flexion), abduction: rangeOf(abduction), twist: rangeOf(twist) },
    },
  );
  const { x, y, z, w } = rig.rig.joints![joint]!.frame.rotation;
  const mounted: THREE.Quaternion = new THREE.Quaternion(x, y, z, w);
  return (frames): IAutoMovieResolvedJointAngles => {
    const carrier: THREE.Quaternion = new THREE.Quaternion().fromArray(frames, 7 * parent + 3).multiply(
      mounted,
    );
    return read(
      carrier.conjugate().multiply(
        new THREE.Quaternion().fromArray(frames, 7 * link + 3),
      ),
    );
  };
}

function rangeOf(
  { range }: IAutoMovieModelProducts.IAxis,
): IAutoMovieAngleRange {
  return range === null ? WHOLE : { min: range[0], max: range[1] };
}
