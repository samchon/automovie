import type {
  IAutoMovieJointAxes,
  IAutoMovieModelProducts,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IStagedJoint } from "./IStagedJoint";

/** The orders of three turns, from the child to the parent, as a basis states them. */
const ORDERS: ReadonlyMap<string, Pick<IAutoMovieJointAxes, "twistPlacement" | "rotationOrder">> = new Map(
  [
    ["flexion abduction twist", { twistPlacement: "proximal" }],
    ["twist flexion abduction", { twistPlacement: "distal" }],
    ["twist abduction flexion", { rotationOrder: "flexion-abduction-twist" }],
  ],
);

/**
 * Read the basis of the three clinical angles from the axes of a joint.
 *
 * @returns `null` for a joint that does not turn about these three axes.
 */
export function stagedJointAxes(
  axes: IStagedJoint["axes"],
): IAutoMovieJointAxes | null {
  const order = ORDERS.get(
    axes.map(({ channel }): string => channel).join(" "),
  );
  if (!order) return null;
  function of(channel: string): IAutoMovieVector3 {
    return axes.find((axis: IAutoMovieModelProducts.IAxis): boolean => axis.channel === channel)!.direction;
  }
  return { flexion: of("flexion"), abduction: of("abduction"), twist: of("twist"), ...order };
}
