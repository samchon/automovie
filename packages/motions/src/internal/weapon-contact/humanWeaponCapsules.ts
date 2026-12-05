import type {
  IAutoMovieMotionWeaponPath,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanWeaponChain } from "../weapon-trajectory/IHumanWeaponChain";

/**
 * A limb's capsules as weapons.
 * Parameter chain: The capsules.
 * Returns: One weapon per id.
 * When the radii do not match the ids.
 */
export function humanWeaponCapsules(chain: IHumanWeaponChain): IAutoMovieMotionWeaponPath[] {
  if (chain.radii.length !== chain.ids.length)
    throw new Error("A weapon chain has one radius per capsule");

  // The chain's ends are its action's trajectory posed at a second: a pure
  // function of the second on the law's solved geometry. A reader of
  // several capsules of the chain reads them together (`IChain` of
  // `IAutoMovieMotionWeaponPath`, `humanWeaponSampleSample`), so the
  // limb is posed once a second for all of them.
  const { read }: IHumanWeaponChain = chain;
  const ends: (t: number) => readonly IAutoMovieVector3[] =
    read === undefined
      ? (t: number): readonly IAutoMovieVector3[] => chain.ends(t)
      : (t: number): readonly IAutoMovieVector3[] => read(t).ends;
  return chain.ids.map((id: string, i: number): IAutoMovieMotionWeaponPath => {
    const after: number = i + 1;
    return {
      id,
      limb: chain.limb,
      ...radius(chain.radii[i]!),
      start: chain.start,
      end: chain.end,
      path: (t: number): IAutoMovieVector3 => ends(t)[i]!,
      tail: (t: number): IAutoMovieVector3 => ends(t)[after]!,
      chain: { ends, index: i },
    };
  });
}

/**
 * A capsule's radius members as a weapon carries them: a tail radius only
 * where the capsule tapers.
 */
function radius(
  radii: RadiusRadii,
): Pick<IAutoMovieMotionWeaponPath, "radius" | "tailRadius"> {
  return radii[0] === radii[1]
    ? { radius: radii[0] }
    : { radius: radii[0], tailRadius: radii[1] };
}

/**
 * A capsule's radii at its two axis ends, metres.
 */
type RadiusRadii = readonly [number, number];
