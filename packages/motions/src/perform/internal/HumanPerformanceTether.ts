import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanPerformanceHold,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanTether,
  IAutoMovieMotionHumanTetherDriven,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareReadHumanGrips } from "./prepareReadHumanGrips";
import { HumanPerformanceObject } from "./HumanPerformanceObject";
import { humanTetherCatenary } from "./humanTetherCatenary";
import { humanTetherReach } from "./humanTetherReach";
import { findHumanProp } from "./findHumanProp";

/*
 * The lines between props (`IAutoMovieMotionHumanTether`): where a line lies at
 * a second, and how it holds its far prop.
 *
 * A line's length is its free metres, or its metres less its rate times the
 * driving articulation's travel at that second
 * (`HumanPerformanceObject.state`), never below zero. The far prop is pulled to
 * the line's length from the near end while no hand or worn span carries it, a
 * driven line only once its articulation has paid it in; a flight pays the line
 * out, so a line long enough never pulls it and one too short stops it. Pulled,
 * it keeps its height and slides along the surface it rests on toward the near
 * end, as a lure drawn back across the water. A slack line hangs as the
 * catenary of its length between its ends (Irvine 1981, Cable Structures).
 */
export namespace HumanPerformanceTether {
  /*
   * The line as it lies at a second.
   * Parameter self: The resolved performance.
   * Parameter subject: The prop the line runs from.
   * Parameter id: The line's id.
   * Returns: At film seconds, the ends, the length, whether taut and the drawn
   * points.
   * For an unknown prop, line or point, or a length of
   * no line.
   */
  export function prepareSpan(
    self: IAutoMovieMotionHumanPerformanceState,
    subject: string,
    id: string,
  ): (t: number) => IAutoMovieMotionHumanTether.ISpan {
    const source: IAutoMovieMotionHumanPerformanceState.IPropState | undefined =
      findHumanProp(self, subject);
    const owner: IAutoMovieMotionHumanProp = declared(source, subject);
    const tether: IAutoMovieMotionHumanTether | undefined = owner.tethers?.find(
      (t: IAutoMovieMotionHumanTether): boolean => t.id === id,
    );
    if (tether === undefined)
      throw refuse(
        "tether",
        id,
        `the prop ${subject} declares no line named ${id}`,
      );
    const near: Point = preparePoint(owner, tether.from);
    const target: IAutoMovieMotionHumanPerformanceState.IPropState | undefined =
      findHumanProp(self, tether.to.prop);
    const far: Point = preparePoint(
      declared(target, tether.to.prop),
      tether.to.point,
    );
    const out: (t: number) => number = prepareOut(
      self,
      tether,
      target?.tethered.find(
        (tied: IAutoMovieMotionHumanPerformanceState.ITethered): boolean =>
          tied.tether === tether,
      ),
    );
    const fromFrame: IAutoMovieMotionHumanPerformanceState.IPropDisplay["frame"] =
      source!.display!.frame;
    const toFrame: IAutoMovieMotionHumanPerformanceState.IPropDisplay["frame"] =
      target!.display!.frame;
    return (t: number): IAutoMovieMotionHumanTether.ISpan => {
      const from: IAutoMovieVector3 = near(fromFrame(t));
      const to: IAutoMovieVector3 = far(toFrame(t));
      const length: number = out(t);
      const taut: boolean =
        AutoMovieEngineVector3.distance(from, to) >= length - 1e-9;
      return {
        from,
        to,
        length,
        taut,
        points: taut ? [from, to] : humanTetherCatenary(from, to, length),
      };
    };
  }

  /*
   * A prop's frame held by the lines that run to it.
   * Parameter self: The resolved performance.
   * Parameter state: The prop and the lines that run to it.
   * Returns: Of film seconds and the frame as its carriers leave it, the frame
   * pulled to each line's length while the prop rests.
   */
  export function preparePull(
    self: IAutoMovieMotionHumanPerformanceState,
    state: IAutoMovieMotionHumanPerformanceState.IPropState,
  ): IPull {
    const { prop: target, tethered: tied }: IAutoMovieMotionHumanPerformanceState.IPropState =
      state;
    if (tied.length === 0)
      return { apply: (_t, rested): IAutoMovieRigidTransform => rested };
    const lines: ILine[] = [];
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
      lines.push(prepareLine(self, target, line, driver?.prop));
    }
    const held: (t: number) => boolean = prepareCarried(self, target.subject);
    function apply(
      t: number,
      rested: IAutoMovieRigidTransform,
      own: IAutoMovieMotionHumanPerformanceHold.IPropOwn | undefined,
      path: readonly IAutoMovieMotionHumanPerformanceState.IMountVisit[],
    ): IAutoMovieRigidTransform {
      // A driven line pulls only once paid in: before its articulation moves it
      // is the line let out, which a cast only pays out further. Read first, it
      // spares the near prop's frame for every read of a prop no line pulls.
      const pulling: readonly IPulling[] = lines.flatMap(
        (line: ILine): readonly IPulling[] => {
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

  /*
   * How far a line is stretched past its length at a second: zero when it
   * reaches.
   * Parameter span: The line as it lies.
   * Returns: Metres.
   */
  export function stretch(span: IAutoMovieMotionHumanTether.ISpan): number {
    return Math.max(
      0,
      AutoMovieEngineVector3.distance(span.from, span.to) - span.length,
    );
  }

  /*
   * The lines by far prop, built once when the performance's props are known
   * (`IAutoMovieMotionHumanPerformanceState.tethered`).
   * Parameter props: The performance's props, by subject.
   * Returns: Each far prop's lines with the prop each runs from, in prop and
   * declaration order.
   */
  export function lines(
    prop: IAutoMovieMotionHumanProp,
    props: readonly IAutoMovieMotionHumanProp[],
  ): IAutoMovieMotionHumanPerformanceState.ITethered[] {
    return props.flatMap(
      (
        owner: IAutoMovieMotionHumanProp,
      ): IAutoMovieMotionHumanPerformanceState.ITethered[] =>
        (owner.tethers ?? [])
          .filter(
            (tether: IAutoMovieMotionHumanTether): boolean =>
              tether.to.prop === prop.subject,
          )
          .map(
            (
              tether: IAutoMovieMotionHumanTether,
            ): IAutoMovieMotionHumanPerformanceState.ITethered => ({
              owner,
              tether,
            }),
          ),
    );
  }
}

/*
 * A line that runs to a prop, as it pulls it.
 */
interface ILine {
  /* The displayed frame of the prop that declares it. */
  frame: (
    t: number,
    own: IAutoMovieMotionHumanPerformanceHold.IPropOwn | undefined,
    path: readonly IAutoMovieMotionHumanPerformanceState.IMountVisit[],
  ) => IAutoMovieRigidTransform;

  /* The articulation travel at a film second, absent for a free line. */
  paid: ((t: number) => number) | undefined;

  /* The line out at a given articulation travel. */
  out: (paid: number) => number;

  /* Its near end in the world, of its owner's frame. */
  near: Point;

  /* Its far end in the world, of the prop's frame. */
  far: Point;
}

/* A line and the travel that makes it pull now. */
interface IPulling {
  line: ILine;
  paid: number | undefined;
}

/* A prop's prepared tether pull and any missing-driver refusal. */
interface IPull {
  apply: (
    t: number,
    rested: IAutoMovieRigidTransform,
    own: IAutoMovieMotionHumanPerformanceHold.IPropOwn | undefined,
    path: readonly IAutoMovieMotionHumanPerformanceState.IMountVisit[],
  ) => IAutoMovieRigidTransform;
  refuse?: () => never;
}

/*
 * A named point in the world, of its prop's frame.
 */
type Point = (frame: IAutoMovieRigidTransform) => IAutoMovieVector3;

/*
 * One line that runs to a prop. Its points and its driven prop are refused where
 * they are read.
 */
function prepareLine(
  self: IAutoMovieMotionHumanPerformanceState,
  target: IAutoMovieMotionHumanProp,
  tied: IAutoMovieMotionHumanPerformanceState.ITethered,
  driver: IAutoMovieMotionHumanProp | undefined,
): ILine {
  const { owner, tether } = tied;
  const source: IAutoMovieMotionHumanPerformanceState.IPropState =
    findHumanProp(self, owner.subject)!;
  const { length }: IAutoMovieMotionHumanTether = tether;
  const paid: ((t: number) => number) | undefined =
    length.kind === "free" ? undefined : preparePaid(self, length, tied, driver);
  return {
    frame: (t, own, path): IAutoMovieRigidTransform =>
      source.display!.frame(t, own, path),
    paid,
    out: prepareLength(tether),
    near: preparePoint(owner, tether.from),
    far: preparePoint(target, tether.to.point),
  };
}

/*
 * Whether a hand or a wear carries the prop at a second. A mount a launch
 * leaves is not read: a flight only pays the line out, so a line long enough
 * never pulls it, and one too short stops it.
 */
function prepareCarried(
  self: IAutoMovieMotionHumanPerformanceState,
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

/*
 * The line out at a second.
 */
function prepareOut(
  self: IAutoMovieMotionHumanPerformanceState,
  tether: IAutoMovieMotionHumanTether,
  tied: IAutoMovieMotionHumanPerformanceState.ITethered | undefined,
): (t: number) => number {
  const read: (paid: number) => number = prepareLength(tether);
  const length: IAutoMovieMotionHumanTether.ILength = tether.length;
  if (length.kind === "free") return (): number => read(0);
  const paid: (t: number) => number = preparePaid(self, length, tied);
  return (t: number): number => read(paid(t));
}

/* The line out after its driver has paid it in. */
function prepareLength({ id, length }: IAutoMovieMotionHumanTether): (paid: number) => number {
  const per: number = length.kind === "free" ? 0 : length.per;
  return (paid: number): number => {
    if (length.metres <= 0)
      throw refuse(
        "tether",
        length.metres,
        `the line ${id} has no line out`,
      );
    return Math.max(0, length.metres - per * paid);
  };
}

/*
 * A driven line's articulation travel at a second, in its own unit: zero,
 * without reading the prop's state, until an action's drive or the prop's own
 * track has begun moving it.
 */
function preparePaid(
  self: IAutoMovieMotionHumanPerformanceState,
  length: IAutoMovieMotionHumanTetherDriven,
  tied: IAutoMovieMotionHumanPerformanceState.ITethered | undefined,
  owner: IAutoMovieMotionHumanProp = prop(self, length.articulation.prop),
): (t: number) => number {
  const { point }: IAutoMovieMotionHumanTetherDriven["articulation"] =
    length.articulation;
  const state: ReturnType<typeof HumanPerformanceObject.prepareState> =
    HumanPerformanceObject.prepareState(self, owner);
  const begin: () => number = prepareBegin(self, owner, point);
  return (t: number): number =>
    (tied?.start ?? begin()) > t
      ? 0
      : (state(t)[point] ?? 0);
}

/*
 * The film second a drive or a track first moves a line's articulation:
 * `-Infinity` for a track, `Infinity` where none does and for a free line.
 */
export function beginHumanTether(
  self: IAutoMovieMotionHumanPerformanceState,
  { length }: IAutoMovieMotionHumanTether,
): number {
  if (length.kind === "free") return Infinity;
  const owner: IAutoMovieMotionHumanProp = prop(self, length.articulation.prop);
  return prepareBegin(self, owner, length.articulation.point)();
}

/* The first writer, with fixed prop tracks selected before a live read. */
function prepareBegin(
  self: IAutoMovieMotionHumanPerformanceState,
  owner: IAutoMovieMotionHumanProp,
  articulation: string,
): () => number {
  if (
    (owner.tracks ?? []).some(
      (track: IAutoMovieMotionHumanProp.ITrack): boolean =>
        track.articulation === articulation,
    )
  )
    return (): number => -Infinity;
  return (): number => {
    let first: number = Infinity;
    for (const person of self.people)
      for (const segment of [...person.segments, ...person.overlays])
        for (const drive of segment.motion.drives)
          if (
            drive.prop === owner.subject &&
            drive.articulation === articulation
          )
            first = Math.min(first, segment.offset + drive.travel.times[0]!);
    return first;
  };
}

/*
 * A prop's named point in the world.
 */
function preparePoint(owner: IAutoMovieMotionHumanProp, id: string): Point {
  const site: IAutoMovieAffordance | undefined = owner.affordances?.find(
    (a: IAutoMovieAffordance): boolean => a.id === id,
  );
  return (frame: IAutoMovieRigidTransform): IAutoMovieVector3 => {
    if (site === undefined)
      throw refuse(
        "tether",
        id,
        `the prop ${owner.subject} declares no point named ${id}`,
      );
    return AutoMovieEngineVector3.add(
      frame.position,
      AutoMovieEngineQuaternion.rotateVector(
        frame.rotation,
        site.frame.translation,
      ),
    );
  };
}

/*
 * A declared prop, or a refusal.
 */
function prop(
  self: IAutoMovieMotionHumanPerformanceState,
  subject: string,
): IAutoMovieMotionHumanProp {
  return declared(findHumanProp(self, subject), subject);
}

/*
 * The prop of a state a prop's name found, or a refusal.
 */
function declared(
  state: IAutoMovieMotionHumanPerformanceState.IPropState | undefined,
  subject: string,
): IAutoMovieMotionHumanProp {
  if (state === undefined)
    throw refuse("tether", subject, `no prop is named ${subject}`);
  return state.prop;
}

type RefuseValue = string | number;

/*
 * A tether refusal.
 */
function refuse(
  axis: string,
  value: RefuseValue,
  reason: string,
): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis,
    value,
    reason,
    fix: "declare the line between existing props' points with line out",
  });
}
