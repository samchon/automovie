import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedProp,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanSegment,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  prepareExternalHumanFrame,
  prepareHumanFrame,
} from "../../authoring/internal/prepareHumanFrame";
import { uprightHumanPropFrame } from "../../authoring/internal/uprightHumanPropFrame";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { findHumanProp } from "./findHumanProp";
import { prepareHumanDrivenBasePosture } from "./prepareHumanDrivenBasePosture";
import { prepareReadPreparedRotation } from "./prepareReadPreparedRotation";
import { prepareReadPreparedVector } from "./prepareReadPreparedVector";
import { refuseHumanMissing } from "./refuseHumanMissing";

type State = IAutoMovieMotionHumanPerformanceState.IPropState;
type Span = IAutoMovieMotionHumanPerformanceState.IDrivenPropSpan;
type Grip = IAutoMovieMotionHumanPerformanceState.IGrip;
type Source = Pick<IAutoMovieMotionHumanSegment, "end">;
type Action = Pick<
  IAutoMovieMotionHumanSegment,
  "context" | "motion" | "offset" | "entryTime" | "end" | "transition"
>;

interface IWriter {
  source: Source;
  span: Span;
}

interface IPropWrites {
  state: State;
  spans: Span[];
}

/** A retained hand can take the prop when its independent path stops. */
export function continuesHumanDrive(grip: Grip, drive: Span): boolean {
  return (
    grip.retained === true &&
    grip.start < drive.end &&
    drive.end < grip.end
  );
}

/**
 * Seat a retained hand on the driven endpoint without changing when it took
 * custody. Rebase any remaining in-hand displacement to that same instant.
 */
export function seatHumanDrivenGrip(
  grip: Grip,
  drive: Span,
  hand: IAutoMovieRigidTransform,
): Grip {
  const offset: IAutoMovieRigidTransform =
    AutoMovieEngineRigidTransform.prepareRelative(hand)(drive.frame(drive.end));
  if (grip.inHand === undefined) return { ...grip, start: drive.end, offset };
  const read: NonNullable<Grip["inHand"]> = grip.inHand;
  const opening: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.inverse(
    read(drive.end, hand, grip.hand),
  );
  return {
    ...grip,
    start: drive.end,
    offset,
    inHand: (t, shown, readGrip): IAutoMovieRigidTransform =>
      AutoMovieEngineRigidTransform.prepareCompose(read(t, shown, readGrip))(
        opening,
      ),
  };
}

/**
 * Index independent prop paths as their actions place and prepare again.
 *
 * A writer owns its half-open film span. Its sampled endpoint becomes the
 * prop's rest frame at the cut or stop. Placement may still shorten a span.
 * Settlement binds the final span and samples that endpoint once.
 */
export function prepareHumanDrivenProp(
  subject: string,
): IAutoMovieMotionHumanPerformanceState.IDrivenProp {
  let writers: IWriter[] = [];
  let settled: readonly Span[] = [];
  let after: (t: number) => number = (): number => 0;
  let read: (t: number) => Span | undefined = provisional;

  function provisional(t: number): Span | undefined {
    for (let i: number = after(t) - 1; i >= 0; --i) {
      const { source, span }: IWriter = writers[i]!;
      const end: number = Math.min(span.end, source.end);
      if (span.start < end) return { ...span, end };
    }
    return undefined;
  }

  function admitted(): Span[] {
    const spans: Span[] = [];
    for (const { source, span } of writers) {
      const end: number = Math.min(span.end, source.end);
      if (end <= span.start) continue;
      if ((spans.at(-1)?.end ?? -Infinity) > span.start)
        throw new AutoMovieMotionHumanRefusal({
          kind: "channel",
          axis: `props.${subject}.track`,
          value: subject,
          reason: `two independent paths move ${subject} at ${span.start} s`,
          fix: "place the paths in separate intervals",
        });
      spans.push({ ...span, end });
    }
    return spans;
  }

  return {
    replace(source: Source, spans: readonly Span[]): void {
      const kept: IWriter[] = writers.filter(
        (writer: IWriter): boolean => writer.source !== source,
      );
      if (spans.length === 0 && kept.length === writers.length) return;
      writers = [
        ...kept,
        ...spans.map((span: Span): IWriter => ({ source, span })),
      ].sort((a: IWriter, b: IWriter): number => a.span.start - b.span.start);
      after = AutoMovieEngineKeyframeSearch.prepareFirstAfter(
        writers.length,
        (i: number): number => writers[i]!.span.start,
      );
      settled = [];
      read = provisional;
    },
    admit(): void {
      admitted();
    },
    settle(): void {
      const spans: readonly Span[] = admitted().map(
        (span: Span): Span => {
          const end: number = span.end;
          const last: IAutoMovieRigidTransform = span.frame(end);
          return {
            ...span,
            frame(t: number): IAutoMovieRigidTransform {
              return t < end
                ? span.frame(t)
                : {
                    position: { ...last.position },
                    rotation: { ...last.rotation },
                  };
            },
          };
        },
      );
      const find: (t: number) => number =
        AutoMovieEngineKeyframeSearch.prepareFirstAfter(
          spans.length,
          (i: number): number => spans[i]!.start,
        );
      settled = spans;
      read = (t: number): Span | undefined => spans[find(t) - 1];
    },
    spans(): readonly Span[] {
      return settled;
    },
    at(t: number): Span | undefined {
      return read(t);
    },
  };
}

/** Bind an action's prop tracks before preparing the body's live inputs. */
export function placeHumanDrivenProps(
  self: Pick<IAutoMovieMotionHumanPerformanceState, "props">,
  action: Action,
  previous?: readonly IAutoMovieMotionHumanPreparedTrack[],
): void {
  const writes: IPropWrites[] = [];
  for (const track of action.motion.tracks) {
    if (track.type !== "prop") continue;
    const state: State | undefined = findHumanProp(self, track.prop);
    if (state === undefined)
      throw refuseHumanMissing(
        "prop",
        track.prop,
        self.props.map(({ prop }): string => prop.subject),
        `props.${track.prop}.track`,
      );
    if (
      state.prop.fixed ||
      state.prop.soft !== undefined ||
      state.prop.motion !== undefined
    )
      refuse(
        track,
        "the prop is fixed, soft or driven by its own motion",
        "name a movable rigid prop with no independent motion callback",
      );
    if (track.weight !== undefined || track.mask !== undefined)
      refuse(
        track,
        "the prop's root path blends with another owner",
        "supply an unweighted root path",
      );
    const span: Span = prepareSpan(action, track);
    const same: IPropWrites | undefined = writes.find(
      (write: IPropWrites): boolean => write.state === state,
    );
    if (same === undefined) writes.push({ state, spans: [span] });
    else same.spans.push(span);
  }
  for (const { state, spans } of writes) state.driven?.replace(action, spans);
  for (const track of previous ?? []) {
    if (
      track.type !== "prop" ||
      writes.some(({ state }): boolean => state.prop.subject === track.prop)
    )
      continue;
    findHumanProp(self, track.prop)?.driven?.replace(action, []);
  }
}

function prepareSpan(
  action: Action,
  track: IAutoMovieMotionHumanPreparedProp,
): Span {
  const { offset }: Action = action;
  const input: IAutoMovieMotionHumanPreparedInput | undefined =
    track.source === undefined ? undefined : action.motion.inputs[track.source];
  const fixed: IAutoMovieMotionFrameTarget | undefined =
    input !== undefined && fixedWorld(input.target) ? input.target : undefined;
  const roots: readonly string[] | undefined =
    fixed === undefined && input !== undefined
      ? rootSources(input.target, action.context.subject)
      : undefined;
  const own: boolean = roots?.includes(action.context.subject) === true;
  const base: ReturnType<typeof prepareHumanDrivenBasePosture> =
    own ? prepareHumanDrivenBasePosture(action) : undefined;
  for (const entity of roots ?? []) {
    if (entity === action.context.subject) continue;
    try {
      action.context.performer(entity);
    } catch {
      refuse(
        track,
        `the live course's root "${entity}" is not a performer`,
        "use an earlier placed performer's root or a fixed world frame",
      );
    }
  }
  const live:
    | ((t: number) => IAutoMovieRigidTransform)
    | undefined =
    input !== undefined && roots !== undefined && (!own || base !== undefined)
      ? prepareHumanFrame(action.context, input.target)(base).at
      : undefined;
  if (
    (input !== undefined || track.input !== undefined) &&
    fixed === undefined &&
    live === undefined
  )
    refuse(
      track,
      "the root path needs a frame independent of the prop and the limb tracks it drives",
      "use a fixed world frame or independent performer roots",
    );
  const compose:
    | ((local: IAutoMovieRigidTransform) => IAutoMovieRigidTransform)
    | undefined =
    fixed === undefined
      ? undefined
      : AutoMovieEngineRigidTransform.prepareCompose(
          prepareExternalHumanFrame(action.context, fixed).at(0),
        );
  const start: number = Math.max(action.entryTime, offset + track.start);
  const end: number = offset + track.end;
  const { transition }: Action = action;
  if (
    own &&
    transition?.offset !== undefined &&
    start < Math.min(end, action.end, transition.cut + transition.duration)
  )
    refuse(
      track,
      "the path starts while the displayed root is blending from the previous action",
      "start the root-relative path after the entry blend",
    );
  const position: (t: number) => IAutoMovieVector3 =
    prepareReadPreparedVector(track.position);
  const rotation: (t: number) => IAutoMovieQuaternion =
    prepareReadPreparedRotation(track.rotation);
  return {
    start,
    end,
    frame(t: number): IAutoMovieRigidTransform {
      const local: number = t - offset;
      const at: IAutoMovieRigidTransform = {
        position: position(local),
        rotation: rotation(local),
      };
      // Godot Transform3D::operator*= (8bcb7986) maps a local origin and
      // basis through the parent at the same instant.
      const world: IAutoMovieRigidTransform = live !== undefined
        ? AutoMovieEngineRigidTransform.prepareCompose(live(local))(at)
        : compose === undefined ? at : compose(at);
      return track.upright === true ? uprightHumanPropFrame(world) : world;
    },
  };
}

/** Identify the only live dependencies an independent prop course can read. */
function rootSources(
  target: IAutoMovieMotionFrameTarget,
  actor: string,
): readonly string[] | undefined {
  switch (target.type) {
    case "world":
      return [];
    case "root":
      return [target.entity ?? actor];
    case "offset":
      return rootSources(target.of, actor);
    case "between": {
      const a: readonly string[] | undefined = rootSources(target.a, actor);
      const b: readonly string[] | undefined = rootSources(target.b, actor);
      return a === undefined || b === undefined ? undefined
        : [...a, ...b, ...(target.axes === "root" ? [actor] : [])];
    }
    default:
      return undefined;
  }
}

/** Admit only frame trees whose evaluation cannot enter a displayed entity. */
function fixedWorld(target: IAutoMovieMotionFrameTarget): boolean {
  switch (target.type) {
    case "world":
      return true;
    case "offset":
      return fixedWorld(target.of);
    case "mirror":
      return fixedWorld(target.of) && fixedWorld(target.plane);
    case "turn":
      return (
        fixedWorld(target.of) &&
        fixedWorld(target.from) &&
        fixedWorld(target.to)
      );
    default:
      return false;
  }
}

function refuse(
  track: IAutoMovieMotionHumanPreparedProp,
  reason: string,
  fix: string,
): never {
  throw new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis: `props.${track.prop}.track`,
    value: track.prop,
    reason,
    fix,
  });
}
