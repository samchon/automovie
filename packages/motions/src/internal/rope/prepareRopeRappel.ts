import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanContactWindowPropSupport,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanRopeDescend,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanEntry } from "../../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanObject } from "../../perform/AutoMovieMotionHumanObject";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { requireHumanValidation } from "../human-refusal-diagnostics/requireHumanValidation";
import { readHumanValidation } from "../human-refusal-diagnostics/readHumanValidation";
import { noHumanMotionValue } from "../human-refusal-diagnostics/noHumanMotionValue";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareBaseEntryGrip } from "../grasp/prepareBaseEntryGrip";
import { standQuietKey } from "../locomotion/standQuietKey";
import { SIDES } from "../reference-frames/SIDES";
import { UP } from "../reference-frames/UP";
import type { IClock as IRopeHoldsClock } from "./rope-holds/IClock";
import type { IOn as IRopeHoldsOn } from "./rope-holds/IOn";
import type { IStep as IRopeHoldsStep } from "./rope-holds/IStep";
import { clock as ropeHoldsClock } from "./rope-holds/clock";
import { on as ropeHoldsOn } from "./rope-holds/on";
import type { ILine as IRopeLineLine } from "./rope-line/ILine";
import { prepareAtHeight } from "./rope-line/prepareAtHeight";
import { read as ropeLineRead } from "./rope-line/read";
import { refusal as ropeLineRefusal } from "./rope-line/refusal";
import { createHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";
import { HumanMotionBound } from "../human-refusal-diagnostics/HumanMotionBound";

/** Land from a near-floor rope lock without changing the entered braking station. */
export function prepareRopeRappel(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanRopeDescend,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const prepared = readHumanValidation(context, () => place(context, props));
  return prepared.success ? prepared.value : prepared;
}

function place(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanRopeDescend,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  AutoMovieMotionHumanEntry.base(context, ["hanging"]);

  const { rope, line: site } = props;
  const reader: ReturnType<IAutoMovieMotionHumanActionContext["prop"]> = context.prop(
    rope,
  );
  const bar: IRopeLineLine = ropeLineRead(context, rope, site);
  const upright: number = Math.cos(
    AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE * AutoMovieEngineQuaternion.DEG2RAD,
  );
  if (reader.prop.fixed !== true || reader.prop.soft !== undefined || bar.axis.y < upright)
    throw ropeLineRefusal("line", site, "the rappel needs a fixed upright bar");

  const brakingRead: ReturnType<typeof prepareBaseEntryGrip> = prepareBaseEntryGrip(
    context,
  );
  const brakes: AutoMovieHumanSide[] = SIDES.filter((side): boolean =>
    brakingRead(side, onLine),
  );
  if (brakes.length !== 1)
    throw createHumanMotionAbort({
      kind: "base",
      axis: "hand",
      value: brakes,
      reason: "the descent starts on one braking grip on the named rope",
      fix: "enter holding this line with one hand and both feet locked",
    });
  const side: AutoMovieHumanSide = brakes[0]!;
  AutoMovieMotionHumanEntry.free(context, {
    side: side === "left" ? "right" : "left",
    axis: "hand",
  });
  for (const foot of SIDES) {
    const lock: IAutoMovieMotionHumanEntryState.ISupport | null =
      AutoMovieMotionHumanEntry.support(context, `${foot}Foot`);
    if (lock?.support.kind !== "prop" || !onLine(lock.support))
      throw createHumanMotionAbort({
        kind: "base",
        axis: "feet",
        value: foot,
        reason: "both feet must bear on the named rope at entry",
        fix: "enter with both sides of the foot lock placed",
      });
  }

  const { body, entry } = context;
  const bones: IAutoMovieResolvedBones = preparePoseBones(body)(entry.pose);
  const grip: IAutoMovieVector3 = AutoMovieMotionHumanObject.prepareGrip(body, { side })(
    bones,
  ).position;
  const points: readonly [IAutoMovieVector3, IAutoMovieVector3] = [
    bones[AutoMovieEngineBoneIndex.leftToes]!.worldPosition,
    bones[AutoMovieEngineBoneIndex.rightToes]!.worldPosition,
  ];
  const midpoint: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(points[0], points[1])(
    0.5,
  );
  const atHeight: ReturnType<typeof prepareAtHeight> = prepareAtHeight(bar);
  const tolerance: number = AutoMovieEngineFilmTolerance.SITE;
  if ([grip, midpoint].some((point): boolean => AutoMovieEngineVector3.distance(point, atHeight(point.y)) > tolerance))
    throw ropeLineRefusal("line", site, "the displayed grip or foot lock misses this line");

  const beat: IAutoMovieMotionHumanDefault.INumbered = AutoMovieMotionHumanDefaults.number(
    context,
    { key: "rope.beat" },
  );
  const step: IAutoMovieMotionHumanDefault.INumbered = AutoMovieMotionHumanDefaults.number(
    context,
    { key: "rope.step" },
  );
  const defaultSpeed: IAutoMovieMotionHumanDefault.INumbered | undefined = props.speed === undefined
    ? AutoMovieMotionHumanDefaults.number(context, { key: "rope.descent" })
    : undefined;
  const speed: number = HumanMotionBound.above(
    "speed",
    props.speed ?? defaultSpeed!.value,
    0,
    "m/s",
  );
  const reach: number = step.value * (body.measure.upperArm + body.measure.forearm);
  const holder: IRopeHoldsOn = ropeHoldsOn(context, rope, site);
  const frame = requireHumanValidation(AutoMovieMotionHumanFrame.bar(context, {
    target: { type: "site", entity: rope, site },
    time: 0,
  }));
  const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    frame.rotation,
    UP,
  );
  const brake: IAutoMovieMotionHumanBase.IHold = {
    effector: { type: "hand", side },
    target: holder.at(grip, normal),
  };
  const left: IAutoMovieMotionHumanBase.IHold = lock("left", points[0]);
  const right: IAutoMovieMotionHumanBase.IHold = lock("right", points[1]);
  const landLeft: ILanding = landing("left", points[0]);
  const landRight: ILanding = landing("right", points[1]);
  const floor: IAutoMovieMotionHumanBase.IHold[] = [
    landLeft.hold,
    landRight.hold,
  ];
  const steps: IRopeHoldsStep[] = [
    {
      stance: { time: "lock", holds: [brake, left, right] },
      duration: beat.value,
      fixed: true,
    },
    {
      stance: { time: "floorLeft", holds: [brake, landLeft.hold, right] },
      duration: landLeft.seconds,
      fixed: true,
    },
    {
      stance: { time: "floorRight", holds: [brake, ...floor] },
      duration: landRight.seconds,
      fixed: true,
    },
    {
      stance: { time: "settle", holds: [brake, ...floor] },
      duration: beat.value,
      fixed: true,
    },
    {
      stance: { time: "release", holds: floor, prefer: standQuietKey(body) },
      duration: beat.value,
    },
  ];
  const clock: IRopeHoldsClock = ropeHoldsClock(context, steps, props.manner);
  const stationary: boolean = reader.restsThrough?.(context.offset + clock.phases.end) ??
    (reader.prop.point === undefined && reader.prop.poseAt === undefined && reader.prop.tracks === undefined &&
      (reader.prop.articulate === undefined || reader.prop.hasArticulations === false));
  if (!stationary)
    throw ropeLineRefusal("line", site, "the bar must stay stationary until the descent ends");

  // Each entry station has been read back from its displayed pose. Rebind the
  // named prop before fitting, since a staged offset's internal name depends
  // on the fitted coordinates and grip custody is separate from foot supports.
  const propSupport: IAutoMovieMotionHumanContactWindowPropSupport = {
    kind: "prop",
    subject: rope,
    affordance: site,
    carries: false,
  };
  const brakePart = `${side}Hand` as const;
  const staged: IAutoMovieMotionHumanActionContext = {
    ...context,
    entry: {
      ...entry,
      supports: [
        ...entry.supports.filter(({ part }): boolean => part !== brakePart && part !== "leftFoot" && part !== "rightFoot"),
        { part: brakePart, kind: "grip", support: propSupport },
        { part: "leftFoot", kind: "plant", support: propSupport },
        { part: "rightFoot", kind: "plant", support: propSupport },
      ],
    },
  };
  const prepared = AutoMovieMotionHumanBase.hang(
    staged,
    clock,
  );
  const base: IAutoMovieMotionHumanPreparedPart | null = prepared.value;
  if (base === null) return noHumanMotionValue(prepared);
  return AutoMovieMotionHumanAuthoring.prepareResult(context, {
    phases: clock.phases,
    base: { ...prepared, value: {
      ...base,
      ...(prepared.success ? { ends: { kind: "standing" } } : {}),
      contacts: base.contacts.map(
        (contact): IAutoMovieMotionHumanPreparedContact =>
          contact.support.kind === "prop" && contact.support.subject === rope
            ? {
                ...contact,
                support: {
                  ...contact.support,
                  carries: false,
                  affordance: site,
                },
              }
            : contact,
      ),
    } },
    parts: [
      prepareHumanPart({
        defaults: [
          beat.use,
          step.use,
          ...(defaultSpeed === undefined ? [] : [defaultSpeed.use]),
        ],
      }),
    ],
  });

  function onLine(support: IAutoMovieMotionHumanContactWindowPropSupport): boolean {
    return support.subject === rope && (support.affordance === site || support.point === site);
  }

  function lock(foot: AutoMovieHumanSide, at: IAutoMovieVector3): IAutoMovieMotionHumanBase.IHold {
    return {
      effector: { type: "foot", side: foot },
      target: holder.at(at, UP),
    };
  }

  function landing(foot: AutoMovieHumanSide, from: IAutoMovieVector3): ILanding {
    const target = {
      type: "surface",
      under: { ...from, y: bar.floor },
    } as const;
    const ground: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.prepareAt(context, { target })(
      0,
    );
    const drop: number = from.y - ground.position.y;
    if (Math.abs(ground.position.y - bar.floor) > tolerance ||
      AutoMovieEngineQuaternion.rotateVector(ground.rotation, UP).y < upright ||
      drop <= tolerance ||
      drop > reach)
      throw ropeLineRefusal("line", site, "enter one rope step above a level floor directly beneath the lock");
    const seconds: number = Math.max(beat.value, drop / speed);
    return {
      seconds,
      hold: { effector: { type: "foot", side: foot }, target },
    };
  }
}

interface ILanding {
  seconds: number;
  hold: IAutoMovieMotionHumanBase.IHold;
}
