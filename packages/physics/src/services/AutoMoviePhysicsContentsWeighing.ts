import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigLink,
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
    let byId: Map<string, IAutoMovieRigLink> | undefined;
    let channelRefs: number = 0;
    for (let i: number = 0; i < rig.rig.links.length; ++i) {
      const link: IAutoMovieRigLink = rig.rig.links[i]!;
      if (!link.contents?.length) continue;
      (byId ??= new Map()).set(link.id, link);
      for (let j: number = 0; j < link.contents.length; ++j)
        channelRefs += link.contents[j]!.channels.length;
    }
    if (byId === undefined) return masses;
    let channel: ((id: string) => number | undefined) | undefined;
    let load: Float64Array | undefined;
    let readCache: Map<number, number> | undefined;
    const readCoordinate = channelRefs > 1
      ? (coordinate: number): number => {
          const known = readCache?.get(coordinate);
          if (known !== undefined) return known;
          const value = read(coordinate);
          (readCache ??= new Map()).set(coordinate, value);
          return value;
        }
      : read;
    let out: IAutoMovieRigMass[] | undefined;
    const limit: number = Math.min(rig.links.length, masses.length);
    for (let number: number = 0; number < limit; ++number) {
      const link: IAutoMovieRigLink | undefined = byId.get(rig.links[number]!.id);
      if (!link?.contents?.length) continue;
      channel ??= findChannel(rig);
      load ??= new Float64Array(10);
      const whole: IAutoMovieRigMass = masses[number]!;
      const updated: IAutoMovieRigMass = fillLink(
        rig,
        link,
        whole,
        readCoordinate,
        channel,
        load,
      );
      if (updated !== whole) {
        out ??= masses.slice();
        out[number] = updated;
      }
    }
    return out ?? masses;
  }
}
