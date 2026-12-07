import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionPropLaunch,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/**
 * A strike's contact speed: the stated speed, or the released prop's launch
 * speed at the contact.
 */
export function prepareStrikeSpeed(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanReach.IStrike<string>,
): (t: number) => number {
  const drive: IAutoMovieMotionHumanReach.IDrive = props.drive;
  if (drive.type === "release") {
    const prop: IAutoMovieMotionHumanPropReader = context.prop(drive.prop);
    return (t: number): number => {
      const launch: IAutoMovieMotionPropLaunch | undefined = prop.launchAt?.(t);
      if (launch === undefined)
        throw new AutoMovieMotionHumanRefusal({
          kind: "affordance",
          axis: "drive",
          value: drive.prop,
          reason: `${drive.prop} is not launched at the contact (${t} s), so it gives no speed`,
          fix: "launch the prop at the strike's contact instant, or state the speed",
        });
      return AutoMovieEngineVector3.length(launch.velocity);
    };
  }
  if (drive.speed <= 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "drive.speed",
      value: drive.speed,
      feasible: { kind: "range", minimum: 0, maximum: Infinity, unit: "m/s" },
      reason: "a strike meets its goal at a positive speed",
      fix: "state the contact speed in metres per second, above 0",
    });
  const { speed } = drive;
  return (): number => speed;
}
