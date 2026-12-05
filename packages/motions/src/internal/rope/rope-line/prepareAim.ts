import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanActionContext, IAutoMovieVector3, IAutoMovieMotionTarget } from "@automovie/interface";

import type { IAim as IRopeLineAim } from "./IAim";
import type { IPoint as IRopeLinePoint } from "./IPoint";
import type { ILine as IRopeLineLine } from "./ILine";

/**
 * Aim a staged point of the named rope, else the action's own target.
 * Parameter context: The action's context.
 * Parameter rope: The rope prop.
 * Parameter staged: The rope's staged points by name, world metres.
 * Parameter line: The rope's line, which a hand's grip faces square across toward
 * the climber.
 * Returns: The aim the support law reads.
 */
export function prepareAim(
  context: IRopeLineAim,
  rope: string,
  staged: readonly IRopeLinePoint[],
  line: IRopeLineLine,
): IAutoMovieMotionHumanActionContext["prepareAim"] {
  // A hand closes round the rope from the climber's side of it: its grip
  // faces from the rope toward the body, square to the rope's axis, so it
  // keeps one attitude wherever along the rope the hand is, never one the
  // wrist must turn through as the hands pass above and below the
  // shoulders. A foot stands on a hold that faces up.
  const d: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    context.entry.posture.root,
    line.low,
  );
  const across: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    d,
    AutoMovieEngineVector3.scale(
      line.axis,
      AutoMovieEngineVector3.dot(d, line.axis),
    ),
  );
  const out: IAutoMovieVector3 =
    AutoMovieEngineVector3.length(across) > 1e-6
      ? AutoMovieEngineVector3.normalize(across)
      : { x: 0, y: 1, z: 0 };
  // Each staged point with the normal its name gives it: a hand's grip faces
  // along `out`, anything else faces up.
  const aimed: { name: string; point: IAutoMovieVector3; normal: IAutoMovieVector3 }[] =
    staged.map(
      ({
        name,
        point,
      }: IRopeLinePoint): {
        name: string;
        point: IAutoMovieVector3;
        normal: IAutoMovieVector3;
      } => ({
        name,
        point,
        normal: name.includes("Hand") ? out : { x: 0, y: 1, z: 0 },
      }),
    );
  return (reference: IAutoMovieMotionTarget) => {
    const found =
      reference.kind === "prop" && reference.subject === rope
        ? aimed.find(
            ({ name }: { name: string }): boolean => name === reference.point,
          )
        : undefined;
    if (found === undefined) return context.prepareAim(reference);
    return () => ({ point: found.point, normal: found.normal });
  };
}
