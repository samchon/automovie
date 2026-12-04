import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
  type AutoMovieEngineMotionKeyCurve,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
  IAutoMovieMotionContactFreedom,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedProp,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanTrunk,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanGripFingers } from "../partner-exchange/prepareHumanGripFingers";
import { prepareHumanGripOnAt } from "../grasp/prepareHumanGripOnAt";
import type { IHumanLimbKey } from "../../internal/prepared-tracks/IHumanLimbKey";
import { joinHumanParts } from "../../internal/part-composition/joinHumanParts";
import { prepareHumanJointTrack } from "../../internal/prepared-tracks/prepareHumanJointTrack";
import { prepareHumanLimbTrack } from "../../internal/prepared-tracks/prepareHumanLimbTrack";
import { prepareHumanPart } from "../../internal/action-preparation/prepareHumanPart";
import { prepareHumanPropTrack } from "../../internal/prepared-tracks/prepareHumanPropTrack";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareReadPreparedRotation } from "../prepared-track-sampling/prepareReadPreparedRotation";
import { prepareReadPreparedVector } from "../prepared-track-sampling/prepareReadPreparedVector";
import {
  prepareAssembleHumanPosture,
} from "../body-kinematics/prepareAssembleHumanPosture";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanContactFreedom } from "../../authoring/AutoMovieMotionHumanContactFreedom";
import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanGrip } from "../../authoring/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanTrunk } from "../../authoring/AutoMovieMotionHumanTrunk";
import type { IHelmetHandApproach } from "../apparel/overhead/IHelmetHandApproach";
import { admitHumanDrivenGripKeys } from "../object-articulation/admitHumanDrivenGripKeys";
import { isFixedWorldFrameTarget } from "../reference-frames/isFixedWorldFrameTarget";
import { prepareCustodyFixtureFrame } from "../prop-custody/prepareCustodyFixtureFrame";
import { prepareHumanBeneath } from "../reference-frames/prepareHumanBeneath";
import { prepareHumanFrame } from "../../authoring/internal/prepareHumanFrame";
import { prepareHumanHelmetApproach } from "../apparel/overhead/prepareHumanHelmetApproach";
import { uprightHumanPropFrame } from "../partner-exchange/uprightHumanPropFrame";

/** Put each acting hand on the same independently driven rigid body. */
export function prepareCustodyShare<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanCustody.IShare<Instant>,
  capture?: IShareWornCapture,
): IAutoMovieMotionHumanPreparedPart {
  const path: readonly IShareKey[] = pathKeys(props);
  const model: IAutoMovieMotionHumanPropReader = capture?.model ?? context.prop(props.prop);
  if (
    model.prop.fixed === true ||
    model.prop.soft !== undefined ||
    model.prop.motion !== undefined ||
    (capture === undefined &&
      (model.prop.worn !== undefined || model.prop.mounted !== undefined))
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "prop",
      value: props.prop,
      reason: "the shared path needs a free rigid prop",
      fix: "name a movable rigid prop with no other placement owner",
    });
  const holders: readonly IShareHolder[] = holderWindows(
    context,
    props,
    model.prop.affordances ?? [],
    path,
  );
  const local: readonly IShareHolder[] = holders.filter(
    ({ subject }: IShareHolder): boolean => subject === context.subject,
  );
  if (local.length === 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: "holders",
      value: context.subject,
      reason: "this performer has no hand in the shared hold",
      fix: "name one of this performer's hands or omit share from their act",
    });

  if (capture !== undefined &&
      (path[0]!.time !== capture.capture ||
        holders.length !== 2 ||
        local.length !== 2 ||
        holders.some(({ start, startsHeld, continues }: IShareHolder): boolean =>
          start !== capture.capture || startsHeld || !continues,
        )))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "holders",
      value: capture.capture,
      reason: "a worn handoff starts its course with both hands closing together",
      fix: "start both retained grips and the rigid course at capture",
    });

  const beneath: (t: number) => IAutoMovieMotionHumanPosture =
    prepareHumanBeneath(context, props.phases.end);
  const course: IShareCourse = prepareCourse(
    context,
    props,
    path,
    holders,
    beneath,
  );
  const assemble: ReturnType<typeof prepareAssembleHumanPosture> | undefined =
    capture === undefined
      ? prepareAssembleHumanPosture(context.body)
      : undefined;
  const still: IAutoMovieMotionHumanPosture | undefined =
    capture === undefined ? undefined : beneath(0);
  const courseKeys: Map<number, IAutoMovieRigidTransform> = new Map();
  function frame(time: number): IAutoMovieRigidTransform {
    const known: IAutoMovieRigidTransform | undefined = courseKeys.get(time);
    if (known !== undefined) return known;
    const placed: IAutoMovieRigidTransform = course.at(time);
    courseKeys.set(time, placed);
    return placed;
  }
  function prepareKeys(
    postureAt: (t: number) => IAutoMovieMotionHumanPosture,
  ): (time: number) => IShareFitKey {
    const keys: Map<number, IShareFitKey> = new Map();
    return (time: number): IShareFitKey => {
      const known: IShareFitKey | undefined = keys.get(time);
      if (known !== undefined) return known;
      const posture: IAutoMovieMotionHumanPosture = still ?? postureAt(time);
      const key: IShareFitKey = {
        time,
        frame: frame(time),
        pose: assemble?.(posture).pose ?? context.entry.pose,
        posture,
      };
      keys.set(time, key);
      return key;
    };
  }

  const input: IAutoMovieMotionHumanPreparedInput = {
    name: `custody.share:${props.prop}`,
    target: { type: "root", entity: props.prop },
  };
  const approach: IShareApproach | undefined = capture === undefined
    ? undefined
    : {
        input: {
          name: `custody.share.approach:${props.prop}`,
          target: { type: "world", transform: capture.seated },
        },
        ...prepareHumanHelmetApproach(context, capture.seated, capture.capture),
      };
  const setup: IShareHands = {
    model,
    course: course.track,
    input,
    at: prepareKeys(beneath),
    local,
    ...(approach === undefined ? {} : { approach }),
  };
  const bindings: readonly IShareBinding[] = local.map(
    (holder: IShareHolder): IShareBinding => {
      const released: boolean = local.some(
        (earlier: IShareHolder): boolean =>
          earlier.side === holder.side && earlier.startsHeld && earlier.end < holder.start,
      );
      return bindHand(
        context, setup, holder,
        released ? undefined : context.entry.holds[holder.side],
      );
    },
  );
  function hands(at: IShareHands["at"]): IAutoMovieMotionHumanPreparedPart[] {
    return local.map(
      (holder: IShareHolder, index: number): IAutoMovieMotionHumanPreparedPart =>
        prepareHand(context, props, { ...setup, at }, holder, bindings[index]!),
    );
  }
  let parts: readonly IAutoMovieMotionHumanPreparedPart[];
  try {
    parts = hands(setup.at);
  } catch (error: unknown) {
    if (
      capture !== undefined || !(error instanceof AutoMovieMotionHumanRefusal) ||
      error.kind !== "reach"
    ) throw error;
    parts = prepareShareRecourse({
      context, props, setup, bindings, hands, prepareKeys, error,
    });
  }
  return joinHumanParts([
    prepareHumanPart({
      inputs: [
        input,
        ...(approach === undefined ? [] : [approach.input]),
        ...(course.input === undefined || holders[0]!.subject !== context.subject
          ? [] : [course.input]),
      ],
      ...(approach === undefined ? {} : { defaults: approach.defaults }),
      tracks: holders[0]!.subject === context.subject ? [course.track] : [],
    }),
    ...parts,
  ]);
}

/** Displayed wear registration already admitted by the removal command. */
interface IShareWornCapture {
  model: IAutoMovieMotionHumanPropReader;
  capture: number;
  seated: IAutoMovieRigidTransform;
}

interface IShareApproach extends ReturnType<typeof prepareHumanHelmetApproach> {
  input: IAutoMovieMotionHumanPreparedInput;
}

interface IShareKey {
  time: number;
  pose: IAutoMovieRigidTransform;
}

interface IShareHolder {
  index: number;
  subject: string;
  side: AutoMovieHumanSide;
  site: IAutoMovieAffordance;
  startsHeld: boolean;
  continues: boolean;
  start: number;
  end: number;
  freedom?: IAutoMovieMotionContactFreedom;
}

interface IShareFitKey {
  time: number;
  frame: IAutoMovieRigidTransform;
  pose: IAutoMoviePose;
  posture: IAutoMovieMotionHumanPosture;
}

interface IShareHands {
  model: IAutoMovieMotionHumanPropReader;
  course: IAutoMovieMotionHumanPreparedProp;
  input: IAutoMovieMotionHumanPreparedInput;
  at: (time: number) => IShareFitKey;
  local: readonly IShareHolder[];
  approach?: IShareApproach;
}

interface IShareCourse {
  track: IAutoMovieMotionHumanPreparedProp;
  input?: IAutoMovieMotionHumanPreparedInput;
  at(t: number): IAutoMovieRigidTransform;
}

interface IShareRecourse {
  context: IAutoMovieMotionHumanActionContext;
  props: IAutoMovieMotionHumanCustody.IShare<string>;
  setup: IShareHands;
  bindings: readonly IShareBinding[];
  hands: (at: IShareHands["at"]) => readonly IAutoMovieMotionHumanPreparedPart[];
  prepareKeys: (
    at: (t: number) => IAutoMovieMotionHumanPosture,
  ) => IShareHands["at"];
  error: AutoMovieMotionHumanRefusal;
}

interface IShareReachKey {
  side: AutoMovieHumanSide;
  time: number;
  before: number;
  after: number;
  goal: IAutoMovieMotionHumanEffectorGoal;
}

/** Adjust one common base, then admit every grip against the adjusted body. */
function prepareShareRecourse({
  context, props, setup, bindings, hands, prepareKeys, error,
}: IShareRecourse): readonly IAutoMovieMotionHumanPreparedPart[] {
  const defaults: IAutoMovieMotionHumanDefault.IValued | undefined =
    props.recourse === undefined
      ? AutoMovieMotionHumanDefaults.value(context, { key: "reach.recourse" })
      : undefined;
  const ladder: readonly IAutoMovieMotionHumanDefault.Recourse[] =
    props.recourse ?? (Array.isArray(defaults?.value)
      ? defaults.value as readonly IAutoMovieMotionHumanDefault.Recourse[] : []);
  if (ladder.length === 0) throw error;
  const keys: readonly IShareReachKey[] = setup.local.flatMap(
    (holder: IShareHolder, index: number): IShareReachKey[] => {
      const times: readonly number[] = handTimes(setup, holder);
      return times.map((time: number, i: number): IShareReachKey => ({
        side: holder.side,
        time,
        before: times[i - 1] ?? 0,
        after: times[i + 1] ?? props.phases.end,
        goal: {
          effector: { type: "hand", side: holder.side, surface: "wrist" },
          target: {
            type: "world",
            transform: AutoMovieEngineRigidTransform.prepareCompose(setup.at(time).frame)(
              bindings[index]!.wrist,
            ),
          },
          align: "frame",
          track: "frozen",
        },
      }));
    },
  );
  const requested: number = Number(error.axis.match(/^holders\[(\d+)\]/)?.[1]);
  const side: AutoMovieHumanSide = setup.local.find(
    (holder: IShareHolder): boolean => holder.index === requested,
  )?.side ?? setup.local[0]!.side;
  const needs: readonly IShareReachKey[] = keys.filter(
    (key: IShareReachKey): boolean => key.side === side,
  );
  for (const rung of ladder) {
    try {
      const body: IAutoMovieMotionHumanPreparedPart = rung === "lean"
        ? prepareShareLean(context, keys)
        : prepareShareReach(context, props.phases.end, needs, side, rung);
      if (body.tracks.length === 0) continue;
      const adjusted: (t: number) => IAutoMovieMotionHumanPosture =
        prepareHumanBeneath(
          AutoMovieMotionHumanAuthoring.over(context, [body]),
          props.phases.end,
        );
      return [
        body,
        ...hands(prepareKeys(adjusted)),
        ...(defaults === undefined ? [] : [prepareHumanPart({ defaults: [defaults.use] })]),
      ];
    } catch (failure: unknown) {
      if (!(failure instanceof AutoMovieMotionHumanRefusal) || failure.kind !== "reach")
        throw failure;
    }
  }
  throw error;
}

/** Solve the shared lean at the grips' authored keys. */
function prepareShareLean(
  context: IAutoMovieMotionHumanActionContext,
  keys: readonly IShareReachKey[],
): IAutoMovieMotionHumanPreparedPart {
  const leans: readonly IAutoMovieMotionHumanTrunk.IWithinLean[] = keys.map(
    (key: IShareReachKey): IAutoMovieMotionHumanTrunk.IWithinLean => ({
      start: key.before,
      time: key.time,
      readEnd: key.time,
      holdEnd: key.time,
      end: key.after,
      goal: key.goal,
    }),
  );
  return AutoMovieMotionHumanTrunk.within(context, { leans });
}

/** Ask the reach owner for a non-arm adjustment for the outlying holder. */
function prepareShareReach(
  context: IAutoMovieMotionHumanActionContext,
  end: number,
  keys: readonly IShareReachKey[],
  side: AutoMovieHumanSide,
  rung: Exclude<IAutoMovieMotionHumanDefault.Recourse, "lean">,
): IAutoMovieMotionHumanPreparedPart {
  const ordered: readonly IShareReachKey[] = [...keys].sort(
    (a: IShareReachKey, b: IShareReachKey): number => a.time - b.time,
  );
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [0, ...ordered.map(({ time }): number => time)]
        .filter((time: number, i: number, times: number[]): boolean =>
          time < end && (i === 0 || time > times[i - 1]!),
        )
        .map((time: number, i: number, times: number[]) => ({
          name: `key${time}`,
          length: (times[i + 1] ?? end) - time,
          fixed: true,
          event: false,
        })),
    });
  const fit: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanReach.arm(
    context,
    {
      phases,
      side,
      recourse: [rung],
      stages: ordered.map(({ time, goal }) => ({
        type: "goal",
        start: time === end ? "end" : `key${time}`,
        goal,
      })),
    },
  );
  return prepareHumanPart({
    inputs: fit.inputs,
    tracks: fit.tracks.filter((track: IAutoMovieMotionHumanPreparedTrack): boolean =>
      track.type !== "limb" || track.limb !== `${side}Arm`,
    ),
    contacts: fit.contacts.filter(({ part }): boolean =>
      part === "leftFoot" || part === "rightFoot",
    ),
    defaults: fit.defaults,
    variations: fit.variations,
  });
}

/** Resolve authored key times before reading frames or fitting arms. */
function pathKeys<Instant extends string>(
  props: IAutoMovieMotionHumanCustody.IShare<Instant>,
): readonly IShareKey[] {
  const keys: IShareKey[] = [];
  if (props.path.length === 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "path",
      value: 0,
      reason: "the shared prop has no path pose",
      fix: "give its pose at one instant at least",
    });
  for (const [i, { time, pose }] of props.path.entries()) {
    const seconds: number = props.phases.time(time);
    if (
      seconds < 0 ||
      seconds > props.phases.end ||
      (i > 0 && seconds <= keys[i - 1]!.time)
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: `path[${i}].time`,
        value: seconds,
        reason: "each path key must follow the previous one inside the action",
        fix: "give one key per instant in clock order",
      });
    keys.push({ time: seconds, pose });
  }
  return keys;
}

/** Resolve shared windows and require continuous coverage of the path. */
function holderWindows<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanCustody.IShare<Instant>,
  sites: readonly IAutoMovieAffordance[],
  path: readonly IShareKey[],
): readonly IShareHolder[] {
  const actionEnd: number = props.phases.end;
  const shared: boolean = props.holders.some(
    ({ subject }: IAutoMovieMotionHumanCustody.IHolder<Instant>): boolean =>
      subject !== undefined && subject !== context.subject,
  );
  const holders: IShareHolder[] = props.holders.map(
    (
      holder: IAutoMovieMotionHumanCustody.IHolder<Instant>,
      index: number,
    ): IShareHolder => {
      const axis: string = `holders[${index}]`;
      if (shared && holder.subject === undefined)
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: `${axis}.subject`,
          value: holder.subject,
          reason: "an implicit holder would change identity across the acts",
          fix: "give each holder's subject on every copy of the shared list",
        });
      const subject: string = holder.subject ?? context.subject;
      const start: number =
        holder.start === undefined ? 0 : props.phases.time(holder.start);
      const end: number =
        holder.end === undefined ? actionEnd : props.phases.time(holder.end);
      if (start < 0 || end > actionEnd || start >= end)
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: `${axis}.end`,
          value: end,
          reason: `${subject}'s ${holder.side} grip needs a forward window inside the action`,
          fix: "name an opening before the release, both inside the phases",
        });
      const site: IAutoMovieAffordance | undefined = sites.find(
        (site: IAutoMovieAffordance): boolean => site.id === holder.site,
      );
      if (site === undefined)
        throw new AutoMovieMotionHumanRefusal({
          kind: "affordance",
          axis: `${axis}.site`,
          value: holder.site,
          feasible: {
            kind: "alternatives",
            values: sites.map(({ id }: IAutoMovieAffordance): string => id),
          },
          reason: `prop "${props.prop}" declares no site "${holder.site}"`,
          fix: "name a site the prop declares",
        });
      return {
        index,
        subject,
        side: holder.side,
        site,
        startsHeld: holder.start === undefined,
        continues: holder.end === undefined,
        start,
        end,
        ...(holder.freedom === undefined ? {} : { freedom: holder.freedom }),
      };
    },
  );
  const ordered: readonly IShareHolder[] = [...holders].sort(
    (a: IShareHolder, b: IShareHolder): number => a.start - b.start,
  );
  const closed: Map<string, Map<AutoMovieHumanSide, number>> = new Map();
  const last: number = path[path.length - 1]!.time;
  let covered: number = path[0]!.time;
  let holding: boolean = false;
  for (const holder of ordered) {
    const hands: Map<AutoMovieHumanSide, number> =
      closed.get(holder.subject) ?? new Map();
    if ((hands.get(holder.side) ?? -Infinity) >= holder.start)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: `holders[${holder.index}].start`,
        value: holder.start,
        reason: `${holder.subject}'s ${holder.side} hand has another grip at that instant`,
        fix: "leave time to move that hand between sites",
      });
    hands.set(holder.side, holder.end);
    closed.set(holder.subject, hands);
    if (holder.start <= covered && holder.end >= covered) {
      holding = true;
      covered = holder.end;
    }
  }
  if (!holding || covered < last)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "holders",
      value: covered,
      reason: `the shared prop has no continuous grip from the first path key through ${last} s`,
      fix: "keep at least one grip closed at each second of the path",
    });
  return holders;
}

/** Compile each pose as a stop and read it against the independent course frame. */
function prepareCourse<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanCustody.IShare<Instant>,
  path: readonly IShareKey[],
  holders: readonly IShareHolder[],
  beneath: (t: number) => IAutoMovieMotionHumanPosture,
): IShareCourse {
  const end: number = Math.max(
    ...holders.map((holder: IShareHolder): number => holder.end),
  );
  const frame: IAutoMovieMotionFrameTarget | undefined = isFixedWorldFrameTarget(
    props.frame,
  )
    ? props.frame
    : prepareCustodyFixtureFrame(context, props.frame, end);
  const input: IAutoMovieMotionHumanPreparedInput | undefined =
    frame === undefined
      ? { name: `custody.share:${props.prop}:course`, target: props.frame }
      : undefined;
  // Godot 8bcb7986 (core/math/transform_3d.cpp) composes a local transform
  // by its parent before passing the composed origin and basis on.
  const fixed: ReturnType<typeof AutoMovieEngineRigidTransform.prepareCompose> | undefined =
    frame === undefined
      ? undefined
      : AutoMovieEngineRigidTransform.prepareCompose(
          AutoMovieMotionHumanFrame.prepareAt(context, { target: frame })(0),
        );
  const keys: readonly IShareKey[] = fixed === undefined
    ? path
    : path.map(({ time, pose }: IShareKey): IShareKey => {
        const world: IAutoMovieRigidTransform = fixed(pose);
        return {
          time,
          pose: props.orientation === "upright"
            ? uprightHumanPropFrame(world)
            : world,
        };
      });
  const track: IAutoMovieMotionHumanPreparedProp = prepareHumanPropTrack({
    prop: props.prop,
    start: Math.min(...holders.map(({ start }: IShareHolder): number => start)),
    end,
    ...(input === undefined ? {} : {
      input: input.name,
      ...(props.orientation === "upright" ? { upright: true } : {}),
    }),
    position: keys.map(
      ({ time, pose }: IShareKey): AutoMovieEngineMotionKeyCurve.IVectorKey => ({
        type: "stop",
        time,
        value: pose.position,
      }),
    ),
    rotation: keys.map(
      ({ time, pose }: IShareKey): AutoMovieEngineMotionKeyCurve.IRotationKey => ({
        type: "stop",
        time,
        value: pose.rotation,
      }),
    ),
  });
  const position: (t: number) => IAutoMovieVector3 =
    prepareReadPreparedVector(track.position);
  const rotation: (t: number) => IAutoMovieQuaternion =
    prepareReadPreparedRotation(track.rotation);
  const parent: ((t: number) => IAutoMovieRigidTransform) | undefined =
    input === undefined
      ? undefined
      : prepareHumanFrame(context, input.target)(beneath).at;
  return {
    track,
    ...(input === undefined ? {} : { input }),
    at(t: number): IAutoMovieRigidTransform {
      const local: IAutoMovieRigidTransform = { position: position(t), rotation: rotation(t) };
      if (parent === undefined) return local;
      const world: IAutoMovieRigidTransform =
        AutoMovieEngineRigidTransform.prepareCompose(parent(t))(local);
      return track.upright === true ? uprightHumanPropFrame(world) : world;
    },
  };
}

/** Fit the arm's branches at keys and bind its fixed wrist and finger poses. */
function prepareHand<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanCustody.IShare<Instant>,
  setup: IShareHands,
  holder: IShareHolder,
  bound: IShareBinding,
): IAutoMovieMotionHumanPreparedPart {
  const { side, site, start, end, startsHeld, continues, index }: IShareHolder =
    holder;
  const hand: "leftHand" | "rightHand" = `${side}Hand`;
  const arm: "leftArm" | "rightArm" = `${side}Arm`;
  const approach: IHelmetHandApproach | undefined =
    setup.approach?.hand(side, site, bound.wrist);
  const times: readonly number[] = handTimes(setup, holder);
  const instants: IShareFitKey[] = times.map(setup.at);
  const freedom: AutoMovieMotionHumanContactFreedom.Read | undefined =
    holder.freedom === undefined || holder.freedom.type === "fixed"
      ? undefined
      : AutoMovieMotionHumanContactFreedom.prepareAt(context, holder.freedom);
  const keys: IHumanLimbKey[] = instants.map(
    ({ time, frame, pose }: IShareFitKey): IHumanLimbKey => {
      // The pole hangs down in the world, including when the load turns over.
      const down: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.inverse(frame.rotation),
        { x: 0, y: -context.body.measure.forearm, z: 0 },
      );
      return {
        time,
        frame,
        pose,
        type: "stop",
        ...(freedom === undefined ? {} : { retainFittedWrist: true }),
        goal: {
          point: bound.wrist.position,
          rotation: bound.wrist.rotation,
          bend: AutoMovieEngineVector3.add(bound.wrist.position, down),
          contact: bound.contact,
          reach: "exact",
          freedom: freedom?.(
            time,
            AutoMovieEngineRigidTransform.preparePoint(frame)(site.frame.translation),
            AutoMovieEngineQuaternion.multiply(frame.rotation, bound.wrist.rotation),
          ) ?? { type: "fixed" },
        },
      };
    },
  );
  const tracks: IAutoMovieMotionHumanPreparedTrack[] = [];
  try {
    const track: IAutoMovieMotionHumanPreparedLimb = prepareHumanLimbTrack({
      start: approach === undefined ? start : 0,
      end,
      body: context.body,
      limb: arm,
      input: setup.input.name,
      keys: approach === undefined ? keys : [...approach.keys, ...keys],
      command: "AutoMovieMotionHumanCustody.share",
      ...(context.work === undefined ? {} : { work: context.work }),
    });
    admitHumanDrivenGripKeys({
      body: context.body,
      track,
      hand,
      keys: instants,
      ...(freedom === undefined ? {} : { freedoms: keys.map((key) => key.goal.freedom) }),
      point: site.frame.translation,
      contact: bound.contact,
      rotation: bound.wrist.rotation,
    });
    if (setup.approach === undefined) tracks.push(track);
    else
      tracks.push(
        { ...track, end: start, input: setup.approach.input.name },
        { ...track, start },
      );
  } catch (error: unknown) {
    if (
      !(error instanceof AutoMovieMotionHumanRefusal) ||
      error.kind !== "reach"
    )
      throw error;
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: `holders[${index}].${error.axis}`,
      value: error.value,
      feasible: error.feasible,
      reason: `${context.subject}'s ${side} grip at "${site.id}": ${error.reason}`,
      fix: error.fix,
    });
  }
  for (const [bone, angles] of Object.entries(bound.fingers)) {
    if (angles === undefined) continue;
    tracks.push(
      prepareHumanJointTrack({
        start: approach === undefined ? start : 0,
        end,
        bone: bone as AutoMovieHumanoidBone,
        blend: "replace",
        angles: approach?.fingers(bone as AutoMovieHumanoidBone, angles) ?? [
          {
            type: "stop",
            time: start,
            value: { x: angles[0], y: angles[1], z: angles[2] },
          },
        ],
      }),
    );
  }
  const from: number = start / props.phases.end;
  return prepareHumanPart({
    tracks,
    contacts: [{
      part: hand,
      kind: "grip",
      start: from,
      end: end / props.phases.end,
      support: {
        kind: "prop",
        subject: props.prop,
        point: site.id,
        // Let placement take over an entry hold on the same side. The prop's
        // independent course has precedence over the contact's carrier.
        carries: true,
      },
    }],
    claims: [{
      entity: props.prop,
      site: site.id,
      holder: { entity: context.subject, effector: hand },
      role: "grip",
      start,
      end: continues ? Infinity : end,
    }],
    holds: continues
      ? [{
          prop: props.prop,
          side,
          start: from,
          fingers: bound.fingers,
          ...(startsHeld && context.entry.uses[side] !== undefined
            ? { use: context.entry.uses[side] }
            : {}),
        }]
      : [],
  });
}

/** Keep the grip window boundaries and only the course keys inside it. */
function handTimes(setup: IShareHands, holder: IShareHolder): readonly number[] {
  const { start, end }: IShareHolder = holder;
  const courseTimes: readonly number[] = setup.course.position.times;
  const times: number[] = [
    start,
    ...courseTimes.filter((time: number): boolean => start < time && time < end),
  ];
  // The wearer holds the lifted course still through the end.
  if (setup.approach === undefined || end <= courseTimes.at(-1)!) times.push(end);
  return times;
}

interface IShareBinding {
  wrist: IAutoMovieRigidTransform;
  contact: IAutoMovieVector3;
  fingers: NonNullable<IAutoMovieMotionHumanPreparedPart["holds"][number]["fingers"]>;
}

/**
 * Fix the hand's prop-local offset once, as the rigid Child Of transform.
 *
 * Unreal Control Rig FBIK's effectors each take the same prop's pose times
 * their own offsets. The limb tracks place those effectors in closed form.
 * Blender Child Of's parent times fixed local offset is the same relation
 * used by the engine attachment. The prop's course never reads the wrists.
 */
function bindHand(
  context: IAutoMovieMotionHumanActionContext,
  setup: IShareHands,
  holder: IShareHolder,
  held: string | undefined,
): IShareBinding {
  const { model, course }: IShareHands = setup;
  const prop: string = course.prop;
  const { side, site, index, startsHeld }: IShareHolder = holder;
  if (startsHeld ? held !== prop : held !== undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: `holders[${index}].site`,
      value: site.id,
      reason: startsHeld
        ? `${context.subject}'s ${side} hand does not enter holding "${prop}"`
        : `${context.subject}'s ${side} hand enters already holding "${held}"`,
      fix: startsHeld ? "enter holding the prop or name a start instant" : "free the hand before this act",
    });
  const local: IAutoMovieMotionHumanPropReader = {
    prop: model.prop,
    frame: (): IAutoMovieRigidTransform => IDENTITY,
  };
  if (!startsHeld) {
    if (setup.approach !== undefined)
      context.work?.({
        kind: "fit",
        operation: "closeHumanGrip",
        command: "AutoMovieMotionHumanCustody.share",
      });
    const grip: IAutoMovieMotionHumanGrip.IHeld =
      AutoMovieMotionHumanGrip.prepareAt(
        { ...context, prop: (): IAutoMovieMotionHumanPropReader => local },
        { side, target: { type: "site", entity: prop, site: site.id } },
      )(0);
    return {
      wrist: { position: grip.goal.point, rotation: grip.goal.rotation! },
      contact: grip.goal.contact!,
      fingers: grip.closure.joints,
    };
  }

  const entryFrame: IAutoMovieRigidTransform = model.frame(context.entry.time);
  const opening: IAutoMovieRigidTransform = setup.at(holder.start).frame;
  const hand: "leftHand" | "rightHand" = `${side}Hand`;
  const displayed: IAutoMovieResolvedBone =
    preparePoseBones(context.body, [hand])(
      context.entry.pose,
    )[AutoMovieEngineBoneIndex[hand]]!;
  const entry: IAutoMovieRigidTransform = {
    position: displayed.worldPosition,
    rotation: displayed.worldRotation,
  };
  const contact: IAutoMovieVector3 = prepareHumanGripOnAt(
    { prop: (): IAutoMovieMotionHumanPropReader => local },
    context.body,
    { subject: prop, affordance: site.id, side, bend: ZERO },
  )(0).goal.contact!;
  const wrist: IAutoMovieRigidTransform =
    AutoMovieEngineRigidTransform.prepareRelative(entryFrame)(entry);
  const point: IAutoMovieVector3 = AutoMovieEngineRigidTransform.preparePoint(
    wrist,
  )(contact);
  const gap: number = AutoMovieEngineVector3.length(
    AutoMovieEngineVector3.subtract(point, site.frame.translation),
  );
  if (gap > AutoMovieEngineFilmTolerance.SITE)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: `holders[${index}].site`,
      value: site.id,
      reason: `${context.subject}'s ${side} entry grip is on a different point of "${prop}"`,
      fix: "name the site already in that hand",
    });
  if (
    AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(opening.position, entryFrame.position),
    ) > AutoMovieEngineFilmTolerance.SITE ||
    AutoMovieEngineQuaternion.angle(opening.rotation, entryFrame.rotation) >
      (AutoMovieEngineFilmTolerance.SITE_ATTITUDE * Math.PI) / 180
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "path[0].pose",
      value: opening,
      reason: "the shared path would jump from the held prop's entry pose",
      fix: "start the path at the prop's displayed entry pose",
    });
  return {
    wrist,
    contact,
    fingers: prepareHumanGripFingers(side)(context.entry.pose),
  };
}

/** The prop-local frame used to prepare a grip. */
const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const IDENTITY: IAutoMovieRigidTransform = {
  position: ZERO,
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};
