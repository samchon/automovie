import {
  AutoMovieGeometryMath,
  AutoMovieGeometryRigPoseOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieResolvedRig,
  IAutoMovieRigJoint,
  IAutoMovieSkinRig,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * List the links of a drawn rig that change their place in the link that they hang on while a
 * staging moves the body.
 *
 * A link does so where its joint slides in the staged or in the drawn rig and where it lies on a
 * floor. It also does where both rigs have the link but hold it from unlike places, so that
 * they carry it on unlike circles. Every other link keeps its offset at rest.
 */
export function listSlidingLinks(
  drawn: IAutoMovieSkinRig | undefined,
  staged: IAutoMovieResolvedRig,
): ReadonlySet<string> {
  // The links that were left out of the staged rig because they only follow slide as well.
  const { rig: whole } = AutoMovieGeometryRigPoseOperations.prepareWholeRig(
    staged,
  );
  const slides: Set<string> = new Set(slidersOf(whole));
  if (!drawn) return slides;
  for (
    const id of
    slidersOf(AutoMovieGeometryRigPoseOperations.numberRig(drawn.rig))
  )
    slides.add(id);
  const joints: readonly IAutoMovieRigJoint[] = drawn.rig.joints ?? [];
  const chained: ReadonlySet<string> = new Set(
    (drawn.floors ?? []).flatMap(({ chain }) =>
      chain.map(({ coordinate }): string => coordinate.of),
    ),
  );
  const own: ReadonlyMap<string, IAutoMovieRigJoint> = jointsByLink(joints);
  const led: ReadonlyMap<string, IAutoMovieRigJoint> = jointsByLink(
    whole.rig.joints ?? [],
  );
  const standsMemo: Map<string, boolean> = new Map();
  for (const { id, child } of joints)
    if (chained.has(id) || (led.has(child) &&
      !hangsAlike(child)))
      slides.add(child);
  return slides;

  /** Whether both rigs hold a link at the same point of the same frame. */
  function hangsAlike(link: string): boolean {
    const [a, b] = [own.get(link)!, led.get(link)!];
    return a.parent === b.parent &&
      samePlace(a.frame.position, b.frame.position) &&
      standsAlike(a.parent);
  }
  /** Whether the frames of a link in both rigs are one. The root of both is where the body stands. */
  function standsAlike(link: string): boolean {
    const cached: boolean | undefined = standsMemo.get(link);
    if (cached !== undefined) return cached;
    const [a, b] = [own.get(link), led.get(link)];
    const same: boolean = !a || !b
      ? !a && !b
      : hangsAlike(link) && sameTurn(a.frame.rotation, b.frame.rotation);
    standsMemo.set(link, same);
    return same;
  }
}

function slidersOf(
  { links, coordinates }: Pick<AutoMovieGeometryRigPoseOperations.INumberedRig, "links" | "coordinates">,
): readonly string[] {
  return coordinates.flatMap(({ motion, link }): readonly string[] =>
    motion === "slide" ? [links[link]!.id] : [],
  );
}

function jointsByLink(
  joints: readonly IAutoMovieRigJoint[],
): ReadonlyMap<string, IAutoMovieRigJoint> {
  return new Map(joints.map((joint) => [joint.child, joint]));
}

/**
 * Metres, and sine of half an angle, within which two frames are one.
 *
 * Both rigs write the frames of one model, and one frame reached by two ways differs by
 * rounding, about 1e-15 for each metre. This stands a million times above that rounding for a
 * body of one metre and still far below what a drawing shows. A frame wrongly taken for another
 * one costs only a stored track.
 */
const SAME: number = 1e-9;

function samePlace(a: IAutoMovieVector3, b: IAutoMovieVector3): boolean {
  return AutoMovieGeometryMath.hypot(a.x - b.x, a.y - b.y, a.z - b.z) <= SAME;
}

/** A quaternion and its opposite are one turn. */
function sameTurn(a: IAutoMovieQuaternion, b: IAutoMovieQuaternion): boolean {
  return [1, -1].some((sign): boolean =>
    AutoMovieGeometryMath.hypot(a.x - sign * b.x, a.y - sign * b.y, a.z - sign * b.z, a.w - sign * b.w) <= SAME);
}
