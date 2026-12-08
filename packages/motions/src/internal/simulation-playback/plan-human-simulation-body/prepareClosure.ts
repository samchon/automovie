import { AutoMovieEngineText } from "@automovie/engine";
import type {
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalSegment,
} from "@automovie/interface";

import type { IOrdered } from "./IOrdered";

/**
 * The subtrees below a set of segments, the root excepted, in code-unit order
 * of their bones.
 */
export function prepareClosure(
  profile: IAutoMoviePhysicalProfile,
): (places: readonly number[]) => string[] {
  function place(bone: string): number {
    return profile.segments.findIndex(
      (segment: IAutoMoviePhysicalSegment): boolean => segment.bone === bone,
    );
  }
  // The segment above each segment; none for the profile's root.
  const above: (number | undefined)[] = [];
  for (const { parent, child } of profile.joints)
    above[place(child)] = place(parent);

  // A segment and those above it, the root excepted.
  function chain(i: number): number[] {
    const parent: number | undefined = above[i];
    return parent === undefined ? [] : [i, ...chain(parent)];
  }
  const ordered: readonly IOrdered[] = profile.segments
    .map(
      ({ bone }: IAutoMoviePhysicalSegment, i: number): IOrdered => ({
        bone,
        chain: chain(i),
      }),
    )
    .sort((a: IOrdered, b: IOrdered): number =>
      AutoMovieEngineText.compareCodeUnits(a.bone, b.bone),
    );
  return (places: readonly number[]): string[] =>
    ordered
      .filter((segment: IOrdered): boolean =>
        segment.chain.some((i: number): boolean => places.includes(i)),
      )
      .map(({ bone }: IOrdered): string => bone);
}
