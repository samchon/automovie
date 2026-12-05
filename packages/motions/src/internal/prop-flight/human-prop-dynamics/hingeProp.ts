import { AutoMovieEngineAffordanceArticulation } from "@automovie/engine";
import type { IAutoMovieMotionHumanProp, IAutoMovieMotionHumanPropDynamics, IAutoMovieAffordance, IAutoMovieIntegrateMotionTrajectory, IAutoMovieAffordanceArticulation } from "@automovie/interface";

import { hinge as humanPropDynamicsHinge } from "./hinge";

/**
 * Give a prop a hinge track under an authored torque. The drive starts at
 * zero angle and speed. The performance holds its final angle.
 * Parameter prop: A prop with a named hinge and an articulation pose reader.
 * Parameter drive: The hinge id, scheduled start, duration, inertia and local
 * torque.
 * Returns: A shallow copy of the prop with the appended articulation track.
 * An inadmissible hinge, drive value, integration knot or
 * requested sample.
 */
export function hingeProp(
  prop: IAutoMovieMotionHumanProp,
  drive: IAutoMovieMotionHumanPropDynamics.IHingeDrive,
): IAutoMovieMotionHumanProp {
  const articulation: string = drive.articulation;
  const subject: string = prop.subject;
  if (
    [...(prop.affordances ?? [])]
      .reverse()
      .find(({ id }: IAutoMovieAffordance): boolean => id === articulation)
      ?.kind !== "hinge" ||
    prop.articulate === undefined
  )
    throw new Error(`${subject}.${articulation}: expected a poseable hinge`);

  const duration: number = drive.duration;
  const inertia: number = drive.inertia;
  if (duration <= 0)
    throw new Error(
      `${subject}.${articulation}: expected a positive duration`,
    );
  if (inertia <= 0)
    throw new Error(
      `${subject}.${articulation}: expected a positive inertia`,
    );
  const start: IAutoMovieMotionHumanProp.ITrack["start"] = drive.start;

  const path: IAutoMovieIntegrateMotionTrajectory.ITrajectory = humanPropDynamicsHinge(
    inertia,
    (t: number): number => drive.torque(t),
    0,
    duration,
    drive.breaks,
  );
  const affordances: readonly IAutoMovieAffordance[] = prop.affordances ?? [];
  const admit: ReturnType<
    typeof AutoMovieEngineAffordanceArticulation.prepareInput
  > = AutoMovieEngineAffordanceArticulation.prepareInput(
    affordances,
    articulation,
  );
  function travel(t: number): number {
    const degrees: number = path.at(t).x[0]! * (180 / Math.PI);
    const input: IAutoMovieAffordanceArticulation.IInput = admit(degrees);
    if (!input.success)
      throw new Error(
        `${subject}.${input.id}: hinge drive travel ${input.travel} at ${t}s is inadmissible (${input.kind})`,
      );
    return degrees;
  }

  // Refuse invalid integration knots at plan time and interpolated travel on read.
  for (const t of path.times) travel(t);
  const track: IAutoMovieMotionHumanProp.ITrack = {
    articulation,
    start,
    duration,
    travel,
  };
  return { ...prop, tracks: [...(prop.tracks ?? []), track] };
}
