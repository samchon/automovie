import { AutoMovieEngineMotionTrajectory, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanStrikingStroke,
  IAutoMovieSuperposeMinimumJerk,
  IAutoMovieVector3,
} from "@automovie/interface";

import { STRIKING_CONTACT_DWELL as DWELL } from "./STRIKING_CONTACT_DWELL";

/** Combine the staged stroke and its optional tracking on the same authored clock. */
export function createStrikingStroke(
  input: IAutoMovieMotionHumanStrikingStroke.IInput,
  preparedBack?: IAutoMovieVector3,
): IAutoMovieMotionHumanStrikingStroke.IStroke {
  function corrections(
    t: number,
  ): readonly IAutoMovieSuperposeMinimumJerk.IUnit[] {
    return input.tracker?.units(t) ?? EMPTY_UNITS;
  }

  // The return from a point at a second: straight, or out through the
  // re-chamber point on two overlapping units (Flash and Hogan's via-point
  // movements are fitted by such overlapping units).
  function recoil(
    from: IAutoMovieVector3,
    at: number,
  ): IAutoMovieSuperposeMinimumJerk.IUnit[] {
    return input.rechamber === undefined
      ? [
          {
            displacement: AutoMovieEngineVector3.subtract(
              preparedBack ?? input.back(),
              from,
            ),
            start: at,
            end: at + input.recoil,
          },
        ]
      : [
          {
            displacement: AutoMovieEngineVector3.subtract(
              input.rechamber,
              from,
            ),
            start: at,
            end: at + 0.45 * input.recoil,
          },
          {
            displacement: AutoMovieEngineVector3.subtract(
              preparedBack ?? input.back(),
              input.rechamber,
            ),
            start: at + 0.35 * input.recoil,
            end: at + input.recoil,
          },
        ];
  }
  function freeRecoil(): readonly IAutoMovieSuperposeMinimumJerk.IUnit[] {
    return recoil(
      [...input.units, ...corrections(input.contact)].reduce(
        (
          p: IAutoMovieVector3,
          u: IAutoMovieSuperposeMinimumJerk.IUnit,
        ): IAutoMovieVector3 => AutoMovieEngineVector3.add(p, u.displacement),
        input.origin,
      ),
      input.contact,
    );
  }
  const preparedRecoil:
    | readonly IAutoMovieSuperposeMinimumJerk.IUnit[]
    | undefined = preparedBack === undefined ? undefined : freeRecoil();
  const launched: ReturnType<
    typeof AutoMovieEngineMotionTrajectory.prepareSuperposeMinimumJerkPosition
  > = AutoMovieEngineMotionTrajectory.prepareSuperposeMinimumJerkPosition(
    input.units,
  );
  const recoiled:
    | ReturnType<
        typeof AutoMovieEngineMotionTrajectory.prepareSuperposeMinimumJerkPosition
      >
    | undefined =
    preparedRecoil === undefined
      ? undefined
      : AutoMovieEngineMotionTrajectory.prepareSuperposeMinimumJerkPosition(
          preparedRecoil,
        );
  function free(t: number): IAutoMovieVector3 {
    // The corrections that have started by this moment.
    const position: IAutoMovieVector3 =
      AutoMovieEngineMotionTrajectory.prepareSuperposeMinimumJerkPosition(
        corrections(t),
      )(launched(input.origin, t), t);
    return input.contact <= t
      ? (recoiled ??
          AutoMovieEngineMotionTrajectory.prepareSuperposeMinimumJerkPosition(
            freeRecoil(),
          ))(position, t)
      : position;
  }

  // The stop is the contact the performance resolved jointly with every
  // other weapon (`fixed`); the stroke scans nothing itself.
  const fixed: number | undefined =
    typeof input.fixed === "number" ? input.fixed : undefined;
  function stop(t: number): number | undefined {
    return fixed !== undefined && fixed <= t ? fixed : undefined;
  }
  const met: IAutoMovieVector3 | undefined =
    preparedBack !== undefined && fixed !== undefined
      ? free(fixed)
      : undefined;
  const preparedStop:
    | readonly IAutoMovieSuperposeMinimumJerk.IUnit[]
    | undefined =
    met === undefined ? undefined : recoil(met, fixed! + DWELL);
  const stopped:
    | ReturnType<
        typeof AutoMovieEngineMotionTrajectory.prepareSuperposeMinimumJerkPosition
      >
    | undefined =
    preparedStop === undefined
      ? undefined
      : AutoMovieEngineMotionTrajectory.prepareSuperposeMinimumJerkPosition(
          preparedStop,
        );
  return {
    stop,
    free,
    end: (t: number): IAutoMovieVector3 => {
      const at: number | undefined = stop(t);
      if (at === undefined) return free(t);
      const from: IAutoMovieVector3 = met ?? free(at);
      return (
        stopped ??
        AutoMovieEngineMotionTrajectory.prepareSuperposeMinimumJerkPosition(
          recoil(from, at + DWELL),
        )
      )(from, t);
    },
  };
}

const EMPTY_UNITS: readonly IAutoMovieSuperposeMinimumJerk.IUnit[] = [];
