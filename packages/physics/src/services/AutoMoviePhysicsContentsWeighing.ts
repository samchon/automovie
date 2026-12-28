import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigMass,
} from "@automovie/interface";

import { fillLink } from "../internal/contents-weighing/fillLink";
import { findChannel } from "../internal/contents-weighing/findChannel";

/** Tell what links weigh while their rooms are as full as they are. */
export namespace AutoMoviePhysicsContentsWeighing {
  /** What is asked. */
  export interface IProps {
    /** The rig whose links hold something. */
    readonly rig: IAutoMovieResolvedRig;

    /** The mass of each link at rest, stated or assumed, in the order of the resolved links. */
    readonly masses: readonly IAutoMovieRigMass[];

    /**
     * Give the value of a coordinate by its number, metres, degrees or a share, at the second
     * that is asked for.
     */
    readonly read: (coordinate: number) => number;
  }

  /**
   * Weigh the links of a rig with what their rooms hold at some values of the coordinates.
   *
   * The mass of a link holds its contents at rest. They are taken out and put in again by the
   * share that is full now, with their centre and inertia. They stand upright in the vessel as
   * at rest, also while it tilts.
   *
   * Everything that weighs a link at a second asks here, so a balance, an impact and a
   * simulation of one body agree.
   *
   * @returns `masses` itself where no link holds anything.
   */
  export function weigh(
    { rig, masses, read }: IProps,
  ): readonly IAutoMovieRigMass[] {
    if (!rig.rig.links.some(({ contents }) => contents?.length)) return masses;
    const byId = new Map(rig.rig.links.map((link) => [link.id, link] as const));
    const channel = findChannel(rig);
    return masses.map((whole, number) => {
      const own = byId.get(rig.links[number].id);
      return own?.contents?.length ? fillLink(rig, own, whole, read, channel) : whole;
    });
  }
}
