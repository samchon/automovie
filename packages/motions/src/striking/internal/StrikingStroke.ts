import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineMotionTrajectory,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanStrikingStroke,
  IAutoMovieSuperposeMinimumJerk,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * One strike's end-joint path (the wrist or the ankle), from its launch through
 * an optional via point (a kick's chamber) to its contact and back, as
 * superposed minimum-jerk units, with the target's online corrections and the
 * stop at the first surface the weapon meets.
 *
 * A strike aims through its target: its delivery unit would end beyond the
 * contact point, at the share where its speed has fallen to the measured share
 * of its peak at impact (impactShare), so it lands moving fast instead
 * of arriving at rest. The unit's end is placed along the strike's declared
 * impact direction (straight on, across for a hook or a round kick, up for an
 * uppercut), and a correcting unit over the same span puts the joint exactly on
 * the contact point at the contact second. Units start with zero velocity and
 * acceleration, so the path is continuous in position, velocity and
 * acceleration everywhere except at a contact, where the weapon stops on the
 * surface it met (an impact) and recoils from there on a minimum-jerk unit to
 * its return point.
 */
export namespace StrikingStroke {
  /*
   * How long a weapon stays on the surface it met before it recoils, seconds:
   * the 10 to 20 ms contact of measured punches and kicks (Pędzich et al. 2006;
   * Gavagan and Sayers 2017), taken at its middle.
   */
  export const DWELL: number = 0.015;

  /*
   * The share of a minimum-jerk unit at which its speed has fallen to a share
   * of its peak, after the peak: `s'(u) = 30 u^2 (1-u)^2` against the peak
   * 1.875 at the middle, solved for `u(1-u)` and the root above one half.
   * Parameter speed: The share of the peak speed, in (0, 1].
   * Returns: The unit share, in [0.5, 1).
   * When the speed share lies outside (0, 1].
   */
  export function impactShare(speed: number): number {
    if (speed <= 0 || speed > 1)
      throw new Error("An impact speed share lies in (0, 1]");
    const product: number = Math.sqrt((speed * 1.875) / 30);
    return (1 + Math.sqrt(Math.max(0, 1 - 4 * product))) / 2;
  }

  /*
   * The delivery's units: to the via point, then through the contact along the
   * impact direction, plus the correction that puts the joint exactly on the
   * contact point at the contact second.
   * Parameter d: The delivery.
   * Returns: Units with film-second starts.
   * When the delivery would end before it begins.
   */
  export function delivery(
    d: IAutoMovieMotionHumanStrikingStroke.IDelivery,
  ): IAutoMovieSuperposeMinimumJerk.IUnit[] {
    const units: IAutoMovieSuperposeMinimumJerk.IUnit[] = [];
    let from: IAutoMovieVector3 = d.origin;
    let begin: number = d.launch;
    if (d.via !== undefined) {
      units.push({
        displacement: AutoMovieEngineVector3.subtract(d.via.point, d.origin),
        start: d.via.start,
        end: d.via.end,
      });
      from = d.via.point;
      begin = d.via.end - d.via.overlap;
    }
    const u: number = impactShare(d.speed);
    const s: number = AutoMovieEngineMotionSampling.prepareMinimumJerk().share(
      u,
    );
    let span: number = d.contact - begin;
    if (span <= 0) throw new Error("A strike's delivery ends after it begins");
    const length: number = AutoMovieEngineVector3.distance(d.impact, from);
    const through: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      d.impact,
      AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.normalize(d.direction),
        length * (1 / s - 1),
      ),
    );
    // A unit that peaks at the given speed lasts 1.875 times its length
    // over that speed; it starts that share of itself before the contact.
    if (d.peak !== undefined) {
      const fast: number =
        (u * 1.875 * AutoMovieEngineVector3.distance(through, from)) / d.peak;
      if (fast < span) {
        begin = d.contact - fast;
        span = fast;
      }
    }
    units.push({
      displacement: AutoMovieEngineVector3.subtract(through, from),
      start: begin,
      end: begin + span / u,
    });
    const reached: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      from,
      AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.subtract(through, from),
        s,
      ),
    );
    const fix: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      d.impact,
      reached,
    );
    if (AutoMovieEngineVector3.length(fix) > 1e-12)
      units.push({ displacement: fix, start: begin, end: begin + span });
    return units;
  }

  /*
   * Evaluate a stroke causally: its position at a second reads the target's
   * corrections and the struck body only at or before that second.
   * Parameter input: The stroke.
   * Parameter preparedBack: Fixed return point from this committed plan, when
   * available. The delivery's tracker must also belong to the same plan.
   * Returns: The evaluator.
   */
  export function create(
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
}

/*
 * Shared absence of correction units; consumers only spread this private
 * readonly list.
 */
const EMPTY_UNITS: readonly IAutoMovieSuperposeMinimumJerk.IUnit[] = [];
