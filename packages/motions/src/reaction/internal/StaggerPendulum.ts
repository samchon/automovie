import { AutoMovieEngineMath, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareStaggerPendulumTrajectories } from "../../internal/human-reaction/balance/prepareStaggerPendulumTrajectories";
import { prepareStaggerTransfer } from "../../internal/human-reaction/balance/prepareStaggerTransfer";
import { staggerNearest } from "./staggerNearest";
import type { staggerPendulumEntry } from "./staggerPendulumEntry";
import type { staggerRecover } from "./staggerRecover";

/*
 * A pushed body's centre of mass over the floor as Hof's inverted pendulum
 * (Hof, Gazendam and Sinke 2005; Hof 2008), with the feet and the steps that
 * bear it: the state a recovery's steps advance (`staggerRecover`).
 *
 * The travel `s` and the velocity `v` are horizontal, from the entry's centre
 * of mass; the extrapolated centre of mass is `s + v / omega`. Each span holds
 * a centre of pressure, as near the extrapolated centre of mass as the bearing
 * feet reach, and is integrated in closed form; the spans are kept as phases
 * the trajectories read.
 *
 * The entry's fixed geometry (`staggerPendulumEntry.prepare`: the centre, root,
 * heading, feet and soles' extents) is read once per search and shared by every
 * speed and foot order it probes. The pendulum prepared on it holds what a push
 * fixes and reads and advances a state (`staggerRecover.IState`) that each
 * operation takes and returns whole, so no state stays in the pendulum.
 */
export interface StaggerPendulum extends staggerPendulumEntry.IFixed {
  /*
   * The body.
   */
  readonly body: IAutoMovieMotionHumanActionContext["body"];

  /*
   * The posture the push meets.
   */
  readonly entry: IAutoMovieMotionHumanActionContext["entry"];

  /*
   * The push's horizontal unit direction, world.
   */
  readonly push: IAutoMovieVector3;

  /*
   * The state of the push at its start: the feet as the entry stands them, no
   * spans or steps, no travel, the centre of mass's speed after the blow along
   * the push, and no second gone.
   * Parameter speed: The centre of mass's speed after the blow, m/s.
   */
  readonly start: (speed: number) => staggerRecover.IState;

  /*
   * The extrapolated centre of mass, from the entry's centre of mass.
   */
  readonly xi: (state: staggerRecover.IState) => IAutoMovieVector3;

  /*
   * The bearing feet's convex outline from the entry's centre of mass.
   */
  readonly bearing: (
    state: staggerRecover.IState,
    sides: readonly AutoMovieHumanSide[],
  ) => IAutoMovieVector3[];

  /*
   * Whether xi lies inside both feet's base, Koolen's zero-step capture region.
   */
  readonly captured: (state: staggerRecover.IState) => boolean;

  /*
   * A span of the pendulum: the centre of pressure as near the extrapolated
   * centre of mass as the bearing feet reach (on it, which holds it, or at the
   * nearest point of their outline).
   */
  readonly bear: (
    state: staggerRecover.IState,
    sides: readonly AutoMovieHumanSide[],
    duration: number,
  ) => staggerRecover.IState;

  /*
   * The centre of pressure where the last span left it, from the entry's centre
   * of mass: a weight shift's end, or a held span's point; before any span, the
   * point of both feet's outline nearest the extrapolated centre of mass, where
   * the push's first span holds it.
   */
  readonly pressure: (state: staggerRecover.IState) => IAutoMovieVector3;

  /*
   * The weight's transfer onto the stance foot before a step: a foot cannot
   * leave the floor bearing weight, nor bear it as it touches down, so the
   * centre of pressure travels from where it stands onto the stance foot's
   * outline by lift-off, loading a foot that has just landed and unloading the
   * one about to leave, over the measured weight-transfer phase (Cyr, Moglo and
   * Smeesters 2005), on a minimum-jerk trajectory (the model's choice; no source
   * gives the trace of a reactive step's), the pendulum integrated under it
   * exactly in one span (`staggerTransfer`).
   *
   * The trajectory ends where the swing that follows holds the centre of pressure,
   * the stance foot's point nearest the extrapolated centre of mass at lift-off
   * (`hold`), so the pressure runs on without a jump from the weight shift into
   * the swing, as it does from the touch-down into the next shift: it moves
   * continuously under the feet, rolling onto the stance foot and shifting
   * between the feet over double support, as the extrapolated centre of mass's
   * stepping models have it (Hof 2008, Hum Mov Sci 27:112). The end is the
   * fixed point of that rule: the extrapolated centre of mass at lift-off is
   * affine in the end, `a + c q` with one scalar `c` of magnitude under one
   * (the end acts through the span's trajectory, `|c| = omega * integral of
   * e^(omega (T - t)) s(t / T) dt` over the span, under 0.3 at the measured 138
   * ms), and the projection onto the convex outline does not expand distances,
   * so the rule contracts and is iterated to `FIXED`.
   */
  readonly transfer: (
    state: staggerRecover.IState,
    stance: AutoMovieHumanSide,
    duration: number,
  ) => staggerRecover.IState;

  /*
   * Where a landing foot must take the centre of pressure for the body to be
   * held there once it has taken the weight: the point the extrapolated centre
   * of mass reaches at the end of a weight shift onto it, the shift running
   * from where the pressure stands (`pressure`) over `duration`. A foot takes no
   * weight as it touches down, so the extrapolated centre of mass runs on over
   * its loading, and a capture step aims where it will be then, the divergent
   * component's continuous double support (Englsberger, Ott and Albu-Schaffer
   * 2015, IEEE Trans Robot 31:355). The extrapolated centre of mass at the
   * shift's end is affine in its target, `a + c q` with one scalar `c`
   * (`transfer`), so the point is `a / (1 - c)` in closed form.
   * Parameter duration: The weight shift's span.
   * Returns: The point, from the entry's centre of mass, on the floor.
   */
  readonly loaded: (
    state: staggerRecover.IState,
    duration: number,
  ) => IAutoMovieVector3;

  /*
   * The pendulum over a span with its centre of pressure held where the last
   * span left it (`pressure`): a swing's, on the stance foot where the weight
   * shift put it.
   */
  readonly hold: (
    state: staggerRecover.IState,
    duration: number,
  ) => staggerRecover.IState;

  /*
   * The pendulum over a span with its centre of pressure held.
   */
  readonly advance: (
    state: staggerRecover.IState,
    p: IAutoMovieVector3,
    duration: number,
  ) => staggerRecover.IState;

  /*
   * The state's spans as world-metre, action-local-second trajectory readers.
   */
  readonly trajectories: (
    state: staggerRecover.IState,
  ) => staggerRecover.ITrajectories;

  /*
   * A step's measured bound in its direction from the performer's heading:
   * between the forward, sideways and backward values on an ellipse.
   */
  readonly bound: (
    direction: IAutoMovieVector3,
    of: Readonly<Record<OfEntryItem, number>>,
  ) => number;
}

export namespace StaggerPendulum {
  /*
   * A point on the floor.
   */
  export function flat(p: IAutoMovieVector3): IAutoMovieVector3 {
    return { x: p.x, y: 0, z: p.z };
  }

  /*
   * Prepare one push's pendulum on its entry's fixed geometry.
   * Parameter body: The body.
   * Parameter entry: The posture the push meets.
   * Parameter push: The push's horizontal unit direction, world.
   * Parameter fixed: The entry's geometry (`staggerPendulumEntry.prepare`) for
   * this same body and entry, shared by every speed one search probes.
   * Returns: The pendulum, whose operations read and advance a state.
   */
  export function prepare(
    body: IAutoMovieMotionHumanActionContext["body"],
    entry: IAutoMovieMotionHumanActionContext["entry"],
    push: IAutoMovieVector3,
    fixed: staggerPendulumEntry.IFixed,
  ): StaggerPendulum {
    const { w, centre, soles }: staggerPendulumEntry.IFixed = fixed;
    const inverseFrequency: number = 1 / w;
    const pushed: IAutoMovieVector3 = flat(push);
    const hullOf: (points: readonly IAutoMovieVector3[]) => IAutoMovieVector3[] =
      AutoMovieEngineMath.prepareConvexHull2D();

    function start(speed: number): staggerRecover.IState {
      return {
        feet: { ...fixed.entered },
        phases: [],
        steps: [],
        s: { x: 0, y: 0, z: 0 },
        v: AutoMovieEngineVector3.scale(pushed, speed),
        t: 0,
      };
    }
    function xi(state: staggerRecover.IState): IAutoMovieVector3 {
      return AutoMovieEngineVector3.add(
        state.s,
        AutoMovieEngineVector3.scale(state.v, inverseFrequency),
      );
    }

    // The actual centre-relative soles of the bearing feet.
    function bearing(
      state: staggerRecover.IState,
      sides: readonly AutoMovieHumanSide[],
    ): IAutoMovieVector3[] {
      return hullOf(
        sides.flatMap((side: AutoMovieHumanSide): IAutoMovieVector3[] =>
          soles[side](state.feet[side]).map(
            (q: IAutoMovieVector3): IAutoMovieVector3 =>
              flat(AutoMovieEngineVector3.subtract(q, centre)),
          ),
        ),
      );
    }
    function captured(state: staggerRecover.IState): boolean {
      const base: IAutoMovieVector3[] = bearing(state, ["left", "right"]);
      return (
        base.length >= 3 && AutoMovieEngineMath.preparePointInHull(base)(xi(state))
      );
    }
    function pressure(state: staggerRecover.IState): IAutoMovieVector3 {
      const last: staggerRecover.IPhase | undefined = state.phases.at(-1);
      return last === undefined
        ? staggerNearest.prepare(bearing(state, ["left", "right"]))(xi(state))
        : last.p;
    }
    function prepareHeld({ p, s, v }: staggerRecover.IPhaseState): staggerRecover.IPhase["read"] {
      const offset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(s, p);
      return (t: number): staggerRecover.IPhaseState => {
        const ch: number = Math.cosh(w * t);
        const sh: number = Math.sinh(w * t);
        return {
          p,
          s: AutoMovieEngineVector3.add(
            AutoMovieEngineVector3.add(
              p,
              AutoMovieEngineVector3.scale(offset, ch),
            ),
            AutoMovieEngineVector3.scale(v, sh / w),
          ),
          v: AutoMovieEngineVector3.add(
            AutoMovieEngineVector3.scale(offset, w * sh),
            AutoMovieEngineVector3.scale(v, ch),
          ),
        };
      };
    }
    function advance(
      state: staggerRecover.IState,
      p: IAutoMovieVector3,
      duration: number,
    ): staggerRecover.IState {
      const read: staggerRecover.IPhase["read"] = prepareHeld({
        p,
        s: state.s,
        v: state.v,
      });
      const end: staggerRecover.IPhaseState = read(duration);
      return {
        feet: state.feet,
        phases: [...state.phases, { start: state.t, p, read }],
        steps: state.steps,
        s: end.s,
        v: end.v,
        t: state.t + duration,
      };
    }
    function hold(
      state: staggerRecover.IState,
      duration: number,
    ): staggerRecover.IState {
      return advance(state, pressure(state), duration);
    }
    function bear(
      state: staggerRecover.IState,
      sides: readonly AutoMovieHumanSide[],
      duration: number,
    ): staggerRecover.IState {
      return advance(
        state,
        staggerNearest.prepare(bearing(state, sides))(xi(state)),
        duration,
      );
    }
    function transfer(
      state: staggerRecover.IState,
      stance: AutoMovieHumanSide,
      duration: number,
    ): staggerRecover.IState {
      // It leaves from where the centre of pressure stands, so the weight
      // reaches a foot that has just landed over this transfer, its loading,
      // and never at its touch-down.
      const p0: IAutoMovieVector3 = pressure(state);

      // It ends where the swing holds it: the stance foot's point nearest the
      // extrapolated centre of mass at the shift's end, the fixed point of a
      // contraction.
      const nearest: ReturnType<typeof staggerNearest.prepare> =
        staggerNearest.prepare(bearing(state, [stance]));
      const lifted = (q: IAutoMovieVector3): IAutoMovieVector3 => {
        const end: ReturnType<ReturnType<typeof prepareStaggerTransfer>> =
          prepareStaggerTransfer(
            { p: p0, s: state.s, v: state.v },
            q,
            duration,
            w,
          )(duration);
        return AutoMovieEngineVector3.add(
          end.s,
          AutoMovieEngineVector3.scale(end.v, inverseFrequency),
        );
      };
      let p1: IAutoMovieVector3 = nearest(xi(state));
      for (let k: number = 0; k < PASSES; k++) {
        const next: IAutoMovieVector3 = nearest(lifted(p1));
        const moved: number = AutoMovieEngineVector3.distance(next, p1);
        p1 = next;
        if (moved <= FIXED) break;
      }

      // One span in closed form over the whole shift (`staggerTransfer`).
      const shift: ReturnType<typeof prepareStaggerTransfer> =
        prepareStaggerTransfer(
          { p: p0, s: state.s, v: state.v },
          p1,
          duration,
          w,
        );
      const end: staggerRecover.IPhaseState = shift(duration);
      const rest: staggerRecover.IPhase["read"] = prepareHeld(end);
      return {
        feet: state.feet,
        phases: [
          ...state.phases,
          {
            start: state.t,
            p: p1,
            read: (t: number): staggerRecover.IPhaseState =>
              t < duration
                ? shift(t)
                : t === duration
                  ? { ...end, s: { ...end.s } }
                  : rest(t - duration),
          },
        ],
        steps: state.steps,
        s: end.s,
        v: end.v,
        t: state.t + duration,
      };
    }
    function loaded(
      state: staggerRecover.IState,
      duration: number,
    ): IAutoMovieVector3 {
      const p0: IAutoMovieVector3 = pressure(state);
      const xiAt = (q: IAutoMovieVector3): IAutoMovieVector3 => {
        const end: ReturnType<ReturnType<typeof prepareStaggerTransfer>> =
          prepareStaggerTransfer(
            { p: p0, s: state.s, v: state.v },
            q,
            duration,
            w,
          )(duration);
        return flat(
          AutoMovieEngineVector3.add(
            end.s,
            AutoMovieEngineVector3.scale(end.v, inverseFrequency),
          ),
        );
      };
      const a: IAutoMovieVector3 = xiAt({ x: 0, y: 0, z: 0 });
      const c: number = xiAt({ x: 1, y: 0, z: 0 }).x - a.x;
      return AutoMovieEngineVector3.scale(a, 1 / (1 - c));
    }
    function bound(
      direction: IAutoMovieVector3,
      of: Readonly<Record<OfEntryItem, number>>,
    ): number {
      const length: number = AutoMovieEngineVector3.length(direction);
      if (length <= 0) return of.side;
      const ahead: number =
        AutoMovieEngineVector3.dot(direction, fixed.forward) / length;
      const aside: number =
        AutoMovieEngineVector3.dot(direction, fixed.across) / length;
      const along: number = ahead >= 0 ? of.forward : of.backward;
      return 1 / Math.sqrt((ahead / along) ** 2 + (aside / of.side) ** 2);
    }
    return {
      ...fixed,
      body,
      entry,
      push,
      start,
      xi,
      bearing,
      captured,
      bear,
      pressure,
      transfer,
      loaded,
      hold,
      advance,
      trajectories: (
        state: staggerRecover.IState,
      ): staggerRecover.ITrajectories =>
        prepareStaggerPendulumTrajectories(state.phases, w, centre),
      bound,
    };
  }

  /*
   * How near, metres, a weight shift's end comes to its fixed point
   * (`transfer`): a nanometre, far under any displayed length.
   */
  const FIXED: number = 1e-9;

  /*
   * The most passes of a weight shift's fixed point (`transfer`): at a
   * contraction under 0.3 a pass, 64 passes leave 3e-34 of the first error, so
   * the bound only guards a degenerate span.
   */
  const PASSES: number = 64;
}

/*
 * The alternatives of `OfEntryItem`'s site.
 */
type OfEntryItem = "forward" | "side" | "backward";
