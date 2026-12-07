import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPerformanceHold,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanTether,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { findHumanProp } from "../action-placement";
import { prepareReadHumanGrips } from "../human-contact-windows/prepareReadHumanGrips";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import type { HumanTetherPointReader } from "./HumanTetherPointReader";
import { humanTetherReach } from "./humanTetherReach";
import { prepareHumanTetherLength } from "./prepareHumanTetherLength";
import { prepareHumanTetherPaid } from "./prepareHumanTetherPaid";
import { prepareHumanTetherPoint } from "./prepareHumanTetherPoint";
import { refuseHumanTether as refuse } from "./refuseHumanTether";

/** Apply active tether constraints to rested prop frames in declaration order. */
export function prepareHumanTetherPull(
  self: IHumanPerformanceState,
  state: IAutoMovieMotionHumanPerformanceState.IPropState,
): IHumanPreparedTetherPull {
  const { prop: target, tethered: tied }: IAutoMovieMotionHumanPerformanceState.IPropState =
    state;
  if (tied.length === 0)
    return { apply: (_t, rested): IAutoMovieRigidTransform => rested };
  const lines: IHumanPreparedTetherLine[] = [];
  for (const line of tied) {
    const { length }: IAutoMovieMotionHumanTether = line.tether;
    const driver:
      | IAutoMovieMotionHumanPerformanceState.IPropState
      | undefined =
      length.kind === "free"
        ? undefined
        : findHumanProp(self, length.articulation.prop);
    if (length.kind === "driven" && driver === undefined) {
      const subject: string = length.articulation.prop;
      function missing(): never {
        throw refuse("tether", subject, `no prop is named ${subject}`);
      }
      return { apply: missing, refuse: missing };
    }
    lines.push(prepareHumanTetherLine(self, target, line, driver?.prop));
  }
  const held: (t: number) => boolean = prepareHumanTetherCarried(
    self,
    target.subject,
  );
  function apply(
    t: number,
    rested: IAutoMovieRigidTransform,
    own: IAutoMovieMotionHumanPerformanceHold.IPropOwn | undefined,
    path: readonly IAutoMovieMotionHumanPerformanceState.IMountVisit[],
  ): IAutoMovieRigidTransform {
    // A driven line pulls only once paid in: before its articulation moves it
    // is the line let out, which a cast only pays out further. Read first, it
    // spares the near prop's frame for every read of a prop no line pulls.
    const pulling: readonly IHumanPullingTether[] = lines.flatMap(
      (line: IHumanPreparedTetherLine): readonly IHumanPullingTether[] => {
        const paid: number | undefined = line.paid?.(t);
        return paid === undefined || paid > 0 ? [{ line, paid }] : [];
      },
    );
    if (pulling.length === 0 || held(t)) return rested;
    if (path.some((visit) => visit.subject === target.subject && visit.time === t))
      throw refuse(
        "tether",
        target.subject,
        `a line returns to ${target.subject} at ${t} s`,
      );
    const visited: readonly IAutoMovieMotionHumanPerformanceState.IMountVisit[] = [
      ...path,
      { subject: target.subject, time: t },
    ];
    let placed: IAutoMovieRigidTransform = rested;
    for (const { line, paid } of pulling) {
      const length: number = line.out(paid ?? 0);
      const near: IAutoMovieVector3 = line.near(line.frame(t, own, visited));
      const far: IAutoMovieVector3 = line.far(placed);
      if (AutoMovieEngineVector3.distance(near, far) <= length) continue;
      const moved: IAutoMovieVector3 = humanTetherReach(near, far, length);
      placed = {
        ...placed,
        position: AutoMovieEngineVector3.add(
          placed.position,
          AutoMovieEngineVector3.subtract(moved, far),
        ),
      };
    }
    return placed;
  }
  return { apply };
}

/**
 * A line that runs to a prop, as it pulls it.
 */
interface IHumanPreparedTetherLine {
  /** The displayed frame of the prop that declares it. */
  frame: (
    t: number,
    own: IAutoMovieMotionHumanPerformanceHold.IPropOwn | undefined,
    path: readonly IAutoMovieMotionHumanPerformanceState.IMountVisit[],
  ) => IAutoMovieRigidTransform;

  /** The articulation travel at a film second, absent for a free line. */
  paid: ((t: number) => number) | undefined;

  /** The line out at a given articulation travel. */
  out: (paid: number) => number;

  /** Its near end in the world, of its owner's frame. */
  near: HumanTetherPointReader;

  /** Its far end in the world, of the prop's frame. */
  far: HumanTetherPointReader;
}

/** A line and the travel that makes it pull now. */
interface IHumanPullingTether {
  line: IHumanPreparedTetherLine;
  paid: number | undefined;
}

/** A prop's prepared tether pull and any missing-driver refusal. */
interface IHumanPreparedTetherPull {
  apply: (
    t: number,
    rested: IAutoMovieRigidTransform,
    own: IAutoMovieMotionHumanPerformanceHold.IPropOwn | undefined,
    path: readonly IAutoMovieMotionHumanPerformanceState.IMountVisit[],
  ) => IAutoMovieRigidTransform;
  refuse?: () => never;
}

/**
 * One line that runs to a prop. Its points and its driven prop are refused where
 * they are read.
 */
function prepareHumanTetherLine(
  self: IHumanPerformanceState,
  target: IAutoMovieMotionHumanProp,
  tied: IAutoMovieMotionHumanPerformanceState.ITethered,
  driver: IAutoMovieMotionHumanProp | undefined,
): IHumanPreparedTetherLine {
  const { owner, tether } = tied;
  const source: IAutoMovieMotionHumanPerformanceState.IPropState =
    findHumanProp(self, owner.subject)!;
  const { length }: IAutoMovieMotionHumanTether = tether;
  const paid: ((t: number) => number) | undefined =
    length.kind === "free"
      ? undefined
      : prepareHumanTetherPaid(self, length, tied, driver);
  return {
    frame: (t, own, path): IAutoMovieRigidTransform =>
      source.display!.frame(t, own, path),
    paid,
    out: prepareHumanTetherLength(tether),
    near: prepareHumanTetherPoint(owner, tether.from),
    far: prepareHumanTetherPoint(target, tether.to.point),
  };
}

/**
 * Whether a hand or a wear carries the prop at a second. A mount a launch
 * leaves is not read: a flight only pays the line out, so a line long enough
 * never pulls it, and one too short stops it.
 */
function prepareHumanTetherCarried(
  self: IHumanPerformanceState,
  subject: string,
): (t: number) => boolean {
  const grips: ReturnType<typeof prepareReadHumanGrips> = prepareReadHumanGrips(
    self,
    subject,
  );
  return (t: number): boolean =>
    grips().some(
      (g: IAutoMovieMotionHumanPerformanceState.IGrip): boolean =>
        g.mount === undefined && g.start <= t && t < g.end,
    );
}
