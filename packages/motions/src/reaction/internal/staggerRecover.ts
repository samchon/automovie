import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import { StaggerPendulum } from "./StaggerPendulum";
import { prepareStaggerAdmission } from "./staggerAdmission";
import { staggerBounds } from "./staggerBounds";
import { prepareStaggerCapture } from "./staggerCapture";
import { prepareStaggerClose } from "./staggerClose";
import { staggerPendulumEntry } from "./staggerPendulumEntry";
import { staggerStep } from "./staggerStep";
import { humanTimingSeconds } from "../../compose/internal/humanTimingSeconds";

/*
 * A stagger's recovery from a push (`stagger`): the steps the capture-point
 * rule places over Hof's pendulum (`StaggerPendulum`, `staggerStep`), the order
 * of the feet searched for the fewest steps, then the closing step and the
 * settling (`staggerClose`), each admitted by the legs (`staggerAdmission`).
 */
export namespace staggerRecover {
  /*
   * One recovery step.
   */
  export interface IStep {
    /*
     * The stepping foot.
     */
    side: AutoMovieHumanSide;

    /*
     * Where it stood before the step.
     */
    from: IAutoMovieMotionHumanFoot.IPlacement;

    /*
     * Where it lands.
     */
    to: IAutoMovieMotionHumanFoot.IPlacement;

    /*
     * The swing's start, seconds since the action's start.
     */
    start: number;

    /*
     * The landing, seconds since the action's start.
     */
    land: number;
  }

  /*
   * A recovery from a push: its steps and the centre of mass's trajectory.
   */
  export interface IRecovery extends ITrajectories {
    /*
     * The steps, in order, the closing step last.
     */
    steps: IStep[];

    /*
     * The extrapolated centre of mass caught by the last catching step, from
     * the entry's centre of mass over the floor, world metres.
     */
    caught: IAutoMovieVector3;

    /*
     * When the centre of mass has come to rest, seconds since the action's
     * start.
     */
    settled: number;

    /*
     * The entry's centre of mass, world metres, the origin of `trajectory`'s
     * travel.
     */
    centre: IAutoMovieVector3;
  }

  /*
   * A span's start, held centre of pressure and initial travel/velocity.
   */
  export interface IPhase {
    /*
     * Its start, seconds since the push.
     */
    start: number;

    /*
     * Its centre of pressure, from the entry's centre of mass.
     */
    p: IAutoMovieVector3;

    /*
     * The travel it started from.
     */
    s: IAutoMovieVector3;

    /*
     * The velocity it started from.
     */
    v: IAutoMovieVector3;

    /*
     * Where a weight shift's centre of pressure runs to on its minimum-jerk
     * trajectory from `p` (`staggerTransfer`); held at `p` when absent.
     */
    to?: IAutoMovieVector3;

    /*
     * The weight shift's seconds, with `to`; held at `to` after them.
     */
    duration?: number;
  }

  /*
   * The original prefix state snapshot/restore transfers between foot orders.
   */
  export interface IState {
    /*
     * The feet.
     */
    feet: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>;

    /*
     * The spans.
     */
    phases: IPhase[];

    /*
     * The steps.
     */
    steps: IStep[];

    /*
     * The travel.
     */
    s: IAutoMovieVector3;

    /*
     * The velocity.
     */
    v: IAutoMovieVector3;

    /*
     * The second.
     */
    t: number;
  }

  /*
   * The trajectories of the spans, read at seconds since the push.
   */
  export interface ITrajectories {
    /*
     * The centre of mass's travel from the entry's.
     */
    trajectory: (t: number) => IAutoMovieVector3;

    /*
     * The centre of pressure on the floor, world metres.
     */
    pressure: (t: number) => IAutoMovieVector3;

    /*
     * The extrapolated centre of mass on the floor, world metres.
     */
    extrapolated: (t: number) => IAutoMovieVector3;
  }

  /*
   * A recovery's steps read by the second; each answer is a step's place among
   * the recovery's steps.
   */
  export interface ISchedule {
    /*
     * The steps of a foot, in order.
     * Parameter side: The stepping foot.
     * Returns: The steps.
     */
    of: (side: AutoMovieHumanSide) => readonly IStep[];

    /*
     * The latest step of a foot that has started by a second.
     * Parameter side: The stepping foot.
     * Parameter t: Seconds since the push.
     * Returns: The step's place, or undefined when the foot has started none.
     */
    started: (side: AutoMovieHumanSide, t: number) => number | undefined;

    /*
     * The latest step of a foot that has landed by a second, within a slack.
     * Parameter side: The stepping foot.
     * Parameter t: Seconds since the push.
     * Parameter slack: Seconds a landing may lie after the second.
     * Returns: The step's place, or undefined when the foot has landed none.
     */
    landed: (
      side: AutoMovieHumanSide,
      t: number,
      slack: number,
    ) => number | undefined;

    /*
     * The step a foot is swinging through at a second: after its start and
     * before its landing less a slack.
     * Parameter side: The stepping foot.
     * Parameter t: Seconds since the push.
     * Parameter slack: Seconds before the landing the swing is taken to end.
     * Returns: The step's place, or undefined when the foot is not swinging.
     */
    swinging: (
      side: AutoMovieHumanSide,
      t: number,
      slack: number,
    ) => number | undefined;

    /*
     * Whether a foot lands within a tolerance of a second.
     * Parameter side: The stepping foot.
     * Parameter t: Seconds since the push.
     * Parameter tolerance: Seconds.
     * Returns: Whether one of its steps lands there.
     */
    touching: (
      side: AutoMovieHumanSide,
      t: number,
      tolerance: number,
    ) => boolean;
  }

  /*
   * Prepare a recovery's steps to be read by the second. Each foot's steps
   * follow one another in time, so a second finds its step on the landings.
   * Parameter steps: The recovery's steps, in order.
   * Returns: The reader of the steps by foot and second.
   */
  export function prepareSchedule(steps: readonly IStep[]): ISchedule {
    const left: number[] = [];
    const right: number[] = [];
    steps.forEach((step: IStep, place: number): void => {
      (step.side === "left" ? left : right).push(place);
    });
    function after(
      list: readonly number[],
      t: number,
      slack: number,
    ): number {
      return AutoMovieEngineKeyframeSearch.firstAfter(
        list.length,
        (index: number): number => steps[list[index]!]!.land - slack,
        t,
      );
    }
    return {
      of: (side: AutoMovieHumanSide): readonly IStep[] =>
        (side === "left" ? left : right).map(
          (place: number): IStep => steps[place]!,
        ),
      started: (side: AutoMovieHumanSide, t: number): number | undefined => {
        const list: readonly number[] = side === "left" ? left : right;
        return list[
          AutoMovieEngineKeyframeSearch.firstAtOrAfter(
            list.length,
            (index: number): number => steps[list[index]!]!.start,
            t,
          ) - 1
        ];
      },
      landed: (
        side: AutoMovieHumanSide,
        t: number,
        slack: number,
      ): number | undefined => {
        const list: readonly number[] = side === "left" ? left : right;
        return list[after(list, t, slack) - 1];
      },
      swinging: (
        side: AutoMovieHumanSide,
        t: number,
        slack: number,
      ): number | undefined => {
        const list: readonly number[] = side === "left" ? left : right;
        const place: number | undefined = list[after(list, t, slack)];
        return place !== undefined && t > steps[place]!.start
          ? place
          : undefined;
      },
      touching: (
        side: AutoMovieHumanSide,
        t: number,
        tolerance: number,
      ): boolean => {
        const list: readonly number[] = side === "left" ? left : right;
        const near: number = AutoMovieEngineKeyframeSearch.firstAfter(
          list.length,
          (index: number): number => steps[list[index]!]!.land,
          t,
        );
        return [list[near - 1], list[near]].some(
          (place: number | undefined): boolean =>
            place !== undefined && Math.abs(steps[place]!.land - t) < tolerance,
        );
      },
    };
  }

  /*
   * Prepare the recovery from a push: the steps the capture-point rule places,
   * the closing step and the centre of mass's trajectory over them.
   *
   * Admitted, each landing is the aimed one where the legs hold it, else the
   * other side of a crossing, else shortened toward the stance foot to the
   * farthest point they hold (`staggerStep`), so the admitted model lands no
   * nearer the extrapolated centre of mass than the pendulum alone. Its capture
   * is taken as implied by the pendulum's, the premise `staggerLimit` states:
   * the search first runs the pendulum alone, and a push it refuses is refused
   * without a single admission.
   * Parameter body: The body.
   * Parameter entry: The posture the push meets.
   * Parameter push: The push's horizontal unit direction, world.
   * Parameter righting: How long the centre of pressure takes to carry the
   * extrapolated centre of mass to rest, seconds.
   * Parameter admitted: Whether the legs admit each step, the close and the rest;
   * the pendulum alone when false, the upper bound `staggerLimit` reads.
   * Parameter fixed: The entry's geometry (`staggerPendulumEntry.prepare`) of this
   * same body and entry, shared by a search over speeds; read here when
   * absent.
   * Returns: The reader of the recovery by the centre of mass's speed after the
   * blow, m/s: the recovery, or null when no order of `STEPS` steps catches,
   * closes and settles it with every step admitted.
   */
  export function prepareRecover(
    body: IAutoMovieMotionHumanActionContext["body"],
    entry: IAutoMovieMotionHumanActionContext["entry"],
    push: IAutoMovieVector3,
    righting: number,
    admitted: boolean = true,
    fixed: staggerPendulumEntry.IFixed = staggerPendulumEntry.prepare(
      body,
      entry,
    ),
  ): (speed: number) => IRecovery | null {
    const { REACTION, STEPS }: typeof staggerBounds = staggerBounds;

    // The prune: a push the pendulum alone refuses is refused unadmitted.
    const pruned: ((speed: number) => IRecovery | null) | undefined = admitted
      ? prepareRecover(body, entry, push, righting, false, fixed)
      : undefined;
    const pendulum: StaggerPendulum = StaggerPendulum.prepare(
      body,
      entry,
      push,
      fixed,
    );
    const { entered, root, forward, across }: StaggerPendulum = pendulum;

    // Koolen's N-step capture distance screens the push: one farther than
    // `STEPS` steps reach is a fall, and no order shorter than the fewest
    // steps that reach it is tried (`staggerCapture`).
    const capture: ReturnType<typeof prepareStaggerCapture> =
      prepareStaggerCapture(pendulum);

    // The order of the feet is chosen with the steps: every order of up to
    // `STEPS` steps is tried, the fewest steps first and, among as many, the
    // order that alternates from the preferred foot first, and the first that
    // catches the body is taken, so forward and backward recoveries alternate
    // their feet (Maki and McIlroy 1997). Pushed forward or backward, the
    // foot further along the push steps first, the rear foot for a push
    // backward. Pushed sideways (nearer the side than the heading), the leg
    // the push unloads steps first, crossing in front of or behind the
    // loaded one: 96% of stepping responses to lateral destabilisation swing
    // the unloaded leg, which lifts much sooner but swings a longer and more
    // complex path (Maki, McIlroy and Perry 1996, J Biomech 29:343); the
    // loaded leg's side-step is the other order of as many steps.
    function ankle(side: AutoMovieHumanSide): number {
      return (
        (entered[side].ankle.x - root.x) * push.x +
        (entered[side].ankle.z - root.z) * push.z
      );
    }
    const along: AutoMovieHumanSide =
      ankle("left") > ankle("right") ? "left" : "right";
    const sideways: boolean =
      Math.abs(AutoMovieEngineVector3.dot(push, across)) >
      Math.abs(AutoMovieEngineVector3.dot(push, forward));
    const first: AutoMovieHumanSide = sideways
      ? along === "left"
        ? "right"
        : "left"
      : along;
    function other(side: AutoMovieHumanSide): AutoMovieHumanSide {
      return side === "left" ? "right" : "left";
    }
    const orders: AutoMovieHumanSide[][] = [];
    for (let n: number = 1; n <= STEPS; n++)
      for (let code: number = 0; code < 1 << n; code++) {
        // Bit k set: step k repeats the foot before it rather than
        // alternating; step 0 set takes the other foot first.
        const order: AutoMovieHumanSide[] = [];
        let foot: AutoMovieHumanSide = (code & 1) === 0 ? first : other(first);
        for (let k: number = 0; k < n; k++) {
          if (k > 0 && (code & (1 << k)) === 0) foot = other(foot);
          order.push(foot);
        }
        orders.push(order);
      }

    // Admitted, each candidate step is read on the pendulum's trajectory so far.
    const admission: ReturnType<typeof prepareStaggerAdmission> =
      prepareStaggerAdmission(body, entry, fixed.bend);
    const admit: Parameters<typeof staggerStep.prepareTake>[1] = admitted
      ? (
          state: IState,
          step: IStep,
          instants: readonly number[],
          crossing: boolean,
        ): boolean =>
          admission({
            ...pendulum.trajectories(state),
            centre: fixed.centre,
            steps: [...state.steps, step],
          })(instants, crossing)
      : undefined;
    const take: ReturnType<typeof staggerStep.prepareTake> =
      staggerStep.prepareTake(pendulum, admit);
    const close: ReturnType<typeof prepareStaggerClose> = prepareStaggerClose(
      pendulum,
      righting,
    );
    const reaction: number = humanTimingSeconds(REACTION);
    return (speed: number): IRecovery | null => {
      if (pruned !== undefined && pruned(speed) === null) return null;
      const start: IState = pendulum.start(speed);
      const fewest: number = capture.fewest(start);
      if (fewest > STEPS) return null;
      for (const order of orders) {
        if (order.length < fewest) continue;
        let state: IState = start;
        let caught: boolean = false;
        for (let k: number = 0; k < order.length; k++) {
          const result: staggerStep.IResult = take(
            state,
            order[k]!,
            k === 0 ? reaction : 0,
            k === 0 && sideways && order[0] === first,
          );
          state = result.state;
          if (result.done === null) break;

          // A step that catches the body may end the order, or another may
          // follow it: the weight still has to reach the landed foot, and a
          // catch the close cannot hold is held by a further step.
          if (result.done && k === order.length - 1) caught = true;
        }
        if (!caught) continue;
        const recovery: IRecovery | null = close(
          state,
          order[order.length - 1]!,
        );
        if (recovery === null) continue;
        if (!admitted) return recovery;

        // The catching steps were admitted as they were taken; then the close
        // at its mid-swing and landing, and the body at rest.
        const last: IStep = recovery.steps.at(-1)!;
        if (
          admission(recovery)(
            [
              last.start,
              (last.start + last.land) / 2,
              last.land,
              recovery.settled,
            ],
            false,
          )
        )
          return recovery;
      }
      return null;
    };
  }
}
