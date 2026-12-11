import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedRoot,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanStep,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanGrip } from "../../authoring/AutoMovieMotionHumanGrip";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { admitHumanEntryBase } from "../action-entry/requireHumanEntryBase";
import { admitHumanEntryPlanted } from "../action-entry/requireHumanEntryPlanted";
import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import { HumanFootRotation } from "../foot-support/HumanFootRotation";
import { humanFootHeading } from "../foot-support/humanFootHeading";
import { prepareHumanFootOffset } from "../jump/prepareHumanFootOffset";
import { joinHumanParts } from "../part-composition/joinHumanParts";
import { ZERO } from "../reference-frames/ZERO";
import type { IBoardFrame } from "./prepare-step-board/IBoardFrame";
import type { Support } from "./prepare-step-board/Support";
import { assertReach } from "./prepare-step-board/assertReach";
import { boardCurve } from "./prepare-step-board/boardCurve";
import { boardSupport } from "./prepare-step-board/boardSupport";
import { footFrame } from "./prepare-step-board/footFrame";
import { legTrack } from "./prepare-step-board/legTrack";
import { localRate } from "./prepare-step-board/localRate";
import { pointRate } from "./prepare-step-board/pointRate";
import { rootTrack } from "./prepare-step-board/rootTrack";
import { sameFrame } from "./prepare-step-board/sameFrame";
import { siteRefusal } from "./prepare-step-board/siteRefusal";
import { still } from "./prepare-step-board/still";
import { prepareHumanJointTrack } from "./prepareHumanJointTrack";
import { humanValidationFailure } from "../human-refusal-diagnostics/humanValidationFailure";
import { readHumanValidation } from "../human-refusal-diagnostics/readHumanValidation";
import type { IHumanWindow } from "../action-admission/IHumanWindow";

/**
 * Transfer two planted feet through ordered swings. A swing is expressed in
 * the receiving frame, with its entering rate relative to that frame and a
 * zero relative rate at touchdown. JoltPhysics 7f019b7, CharacterSpaceShipTest
 * and CharacterPlanetTest, inherit the supporting surface's point velocity.
 * The carrier displacement is composed by the evaluator's prepared inputs.
 */
export function prepareStepBoard<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanStep.IBoard<Instant>,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, IAutoMovieMotionHumanPreparedPart | null> {
  const { phases }: typeof props = props;
  const beats: IAutoMovieResult<IHumanWindow & { leadOn: number }, IAutoMovieMotionError, null> = readHumanValidation(context, () => ({
    start: phases.time(props.start),
    leadOn: phases.time(props.time),
    end: phases.time(props.end),
  }));
  if (!beats.success) return beats;
  const { start, leadOn, end } = beats.value;
  if (start < 0 || leadOn <= start || end <= leadOn || phases.end < end)
    return humanValidationFailure(context, [{
      kind: "parameter", axis: "time", value: leadOn,
      reason: "the leading landing must follow the first lift and precede the trailing landing",
      fix: "order start, time and end within the phases",
    }], start);
  const based: ReturnType<typeof admitHumanEntryBase> = admitHumanEntryBase(context, ["standing"]);
  if (!based.success) return based;
  const planted: ReturnType<typeof admitHumanEntryPlanted> = admitHumanEntryPlanted(context);
  if (!planted.success) return planted;
  const clearance = AutoMovieMotionHumanDefaults.number(context, {
    key: "step.clearance",
  });
  const inputs: IAutoMovieMotionHumanPreparedInput[] = [];
  const frames: IBoardFrame[] = [];
  function bind(target: IAutoMovieMotionFrameTarget | undefined, support: Support): IBoardFrame {
    if (target === undefined) return { support, at: () => still() };
    const slot: number = inputs.findIndex(({ target: bound }) =>
      sameFrame(bound, target),
    );
    if (slot !== -1) return frames[slot]!;
    const input: string = `board.support.${inputs.length}`;
    const frame: IBoardFrame = {
      input,
      support,
      at: target.type === "world"
        ? () => still(target.transform)
        : AutoMovieMotionHumanFrame.prepareSample(context, { target }),
    };
    inputs.push({ name: input, target });
    frames.push(frame);
    return frame;
  }
  function source(side: AutoMovieHumanSide): IAutoMovieResult<IBoardFrame, IAutoMovieMotionError, null> {
    const support: Support = context.entry.supports.find(({ part }) => part === `${side}Foot`)?.support ?? { kind: "ground" };
    if (support.kind === "ground") return { success: true, value: bind(undefined, support) };
    if (support.kind !== "prop") return siteRefusal(context, "from", side);
    return readHumanValidation(context, () => bind(
      support.point === undefined
        ? { type: "root", entity: support.subject }
        : { type: "site", entity: support.subject, site: support.point },
      support,
    ));
  }
  function destination(side: AutoMovieHumanSide): IAutoMovieResult<IBoardFrame, IAutoMovieMotionError, null> {
    const target: IAutoMovieMotionFrameTarget = props.onto[side];
    const support: ReturnType<typeof boardSupport> = boardSupport(context, target, side);
    return support.success
      ? readHumanValidation(context, () => bind(target, support.value))
      : support;
  }
  const leftFrom: ReturnType<typeof source> = source("left");
  const rightFrom: ReturnType<typeof source> = source("right");
  const leftOnto: ReturnType<typeof destination> = destination("left");
  const rightOnto: ReturnType<typeof destination> = destination("right");
  if (!leftFrom.success || !rightFrom.success || !leftOnto.success || !rightOnto.success)
    return {
      success: false,
      value: null,
      errors: [leftFrom, rightFrom, leftOnto, rightOnto].flatMap((frame) => frame.success ? [] : frame.errors),
    };
  const from: Record<AutoMovieHumanSide, IBoardFrame> = {
    left: leftFrom.value,
    right: rightFrom.value,
  };
  const onto: Record<AutoMovieHumanSide, IBoardFrame> = {
    left: leftOnto.value,
    right: rightOnto.value,
  };
  const departures: Record<AutoMovieHumanSide, IAutoMovieRigidTransform> = {
    left: footFrame(context.entry.feet.left),
    right: footFrame(context.entry.feet.right),
  };
  // A cut can enter after action time zero. The supplied ankles and root
  // describe that entry second, so bind them to the source as it stands then.
  const entered: number = context.entry.time - context.offset;
  const leftSource: IAutoMovieRigidTransform = from.left.at(entered).transform;
  const rightSource: IAutoMovieRigidTransform = from.right === from.left
    ? leftSource
    : from.right.at(entered).transform;
  const anchored: Record<AutoMovieHumanSide, IAutoMovieRigidTransform> = {
    left: AutoMovieEngineRigidTransform.prepareRelative(leftSource)(
      departures.left,
    ),
    right: AutoMovieEngineRigidTransform.prepareRelative(rightSource)(
      departures.right,
    ),
  };
  function ankleAt(frame: IBoardFrame, local: IAutoMovieRigidTransform, second: number): IAutoMovieRigidTransform {
    return AutoMovieEngineRigidTransform.prepareCompose(frame.at(second).transform)(
      local,
    );
  }
  const leftLaunch: IAutoMovieRigidTransform = ankleAt(
    from.left,
    anchored.left,
    start,
  );
  const rightLaunch: IAutoMovieRigidTransform = ankleAt(
    from.right,
    anchored.right,
    start,
  );
  const leftLead: IAutoMovieMotionFrameSample = onto.left.at(leadOn);
  const rightLead: IAutoMovieMotionFrameSample = onto.right.at(leadOn);
  const lead: AutoMovieHumanSide = props.lead ?? (
    AutoMovieEngineVector3.distance(leftLaunch.position, leftLead.transform.position) <=
    AutoMovieEngineVector3.distance(rightLaunch.position, rightLead.transform.position) ? "left" : "right"
  );
  const trail: AutoMovieHumanSide = lead === "left" ? "right" : "left";
  const trailOff: number = (leadOn + end) / 2;
  const trailingLaunch: IAutoMovieMotionFrameSample = from[trail].at(trailOff);
  const leadingLaunch: IAutoMovieMotionFrameSample = from[lead].at(start);
  const landAtLead: IAutoMovieMotionFrameSample = lead === "left"
    ? leftLead
    : rightLead;
  const landAtTrail: IAutoMovieMotionFrameSample = onto[trail].at(end);
  const maxStep: number = 0.45 * context.body.measure.hipHeight;
  const contacts: IAutoMovieMotionHumanPreparedContact[] = [];
  function step(
    side: AutoMovieHumanSide,
    lift: number,
    land: number,
    launch: IAutoMovieMotionFrameSample,
    receive: IAutoMovieMotionFrameSample,
  ): IAutoMovieResult<IAutoMovieMotionHumanPreparedTrack[], IAutoMovieMotionError, null> {
    const pre: IBoardFrame = from[side];
    const post: IBoardFrame = onto[side];
    const sourcePose: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.prepareCompose(launch.transform)(
      anchored[side],
    );
    const reception: IAutoMovieMotionFrameSample = post.at(lift);
    const inDestination: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.prepareRelative(reception.transform)(
      sourcePose,
    );
    const sole: IAutoMovieVector3 = prepareHumanFootOffset(context.body, side, "sole")();
    const rotation = HumanFootRotation(
      humanFootHeading(inDestination.rotation),
      0,
    );
    const finish: IAutoMovieRigidTransform = {
      position: AutoMovieEngineVector3.scale(
        AutoMovieEngineQuaternion.rotateVector(rotation, sole),
        -1,
      ),
      rotation,
    };
    const landing: IAutoMovieVector3 = AutoMovieEngineRigidTransform.preparePoint(receive.transform)(
      finish.position,
    );
    const span: number = AutoMovieEngineVector3.distance(
      sourcePose.position,
      landing,
    );
    const reached: ReturnType<typeof assertReach> = assertReach(context, side, span, maxStep, land, landing);
    if (!reached.success) return reached;
    const rise: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(inDestination.position, finish.position)(
      0.5,
    );
    rise.y = Math.max(inDestination.position.y, finish.position.y) + clearance.value;
    const leadRate: IAutoMovieVector3 = localRate(
      reception,
      sourcePose.position,
      pointRate(launch, sourcePose.position),
    );
    const midRate: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.subtract(finish.position, inDestination.position),
      1 / (land - lift),
    );
    const motion: IAutoMovieMotionHumanPreparedLimb = legTrack(
      context,
      side,
      post,
      lift,
      phases.end,
      inDestination,
      finish,
      land,
    );
    if (lift > 0) contacts.push({ part: `${side}Foot`, kind: "plant", start: 0, end: lift / phases.end, support: pre.support });
    contacts.push({
      part: `${side}Foot`,
      kind: "plant",
      start: land / phases.end,
      end: 1,
      socket: { type: "point", point: sole },
      support: post.support.kind === "ground"
        ? { kind: "ground", height: receive.transform.position.y }
        : post.support,
    });
    const toes = context.entry.posture.joints[`${side}Toes`];
    return { success: true, value: [
      ...(lift === 0 ? [] : [legTrack(context, side, pre, 0, lift, anchored[side])]),
      {
        ...motion,
        position: boardCurve([
          { time: lift, point: inDestination.position, rate: leadRate },
          { time: (lift + land) / 2, point: rise, rate: { ...midRate, y: 0 } },
          { time: land, point: finish.position, rate: ZERO },
        ]),
      },
      prepareHumanJointTrack({
        bone: `${side}Toes`,
        start: lift,
        end: phases.end,
        blend: "replace",
        angles: [
          {
            type: "stop",
            time: lift,
            value: { x: toes?.[0] ?? 0, y: toes?.[1] ?? 0, z: toes?.[2] ?? 0 },
          },
          { type: "stop", time: land, value: ZERO },
        ],
      }),
    ] };
  }
  const leadTrack: ReturnType<typeof step> = step(
    lead,
    start,
    leadOn,
    leadingLaunch,
    landAtLead,
  );
  const trailTrack: ReturnType<typeof step> = step(
    trail,
    trailOff,
    end,
    trailingLaunch,
    landAtTrail,
  );
  if (!leadTrack.success || !trailTrack.success)
    return {
      success: false,
      value: null,
      errors: [...(leadTrack.success ? [] : leadTrack.errors), ...(trailTrack.success ? [] : trailTrack.errors)],
    };
  const entry = context.entry.posture;
  const root: IAutoMovieRigidTransform = {
    position: entry.root,
    rotation: humanPostureHeading(entry),
  };
  const bearing: IBoardFrame = from[trail];
  const bearingReference: IAutoMovieRigidTransform = trail === "left"
    ? leftSource
    : rightSource;
  const localRoot: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.prepareRelative(bearingReference)(
    root,
  );
  const supportAtStart: IAutoMovieMotionFrameSample = bearing.at(start);
  const openingRoot: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.prepareCompose(supportAtStart.transform)(
    localRoot,
  );
  const receiving: IBoardFrame = onto[lead];
  const receivingStart: IAutoMovieMotionFrameSample = receiving.at(start);
  const receivingEnd: IAutoMovieMotionFrameSample = receiving.at(end);
  const fromRoot: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.prepareRelative(receivingStart.transform)(
    openingRoot,
  );
  const feetMiddle: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(leftLaunch.position, rightLaunch.position)(
    0.5,
  );
  const destinationMiddle: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(receivingEnd.transform.position, landAtTrail.transform.position)(
    0.5,
  );
  const vertical: number = (context.entry.feet.left.ankle.y + context.entry.feet.right.ankle.y) / 2 - context.body.measure.ankleHeight;
  const worldEnd: IAutoMovieVector3 = {
    x: destinationMiddle.x + openingRoot.position.x - feetMiddle.x,
    y: destinationMiddle.y + root.position.y - vertical,
    z: destinationMiddle.z + openingRoot.position.z - feetMiddle.z,
  };
  const toRoot: IAutoMovieVector3 = AutoMovieEngineRigidTransform.prepareLocalPoint(receivingEnd.transform)(
    worldEnd,
  );
  const openingRate: IAutoMovieVector3 = start === 0
    ? context.entry.velocity.linear
    : pointRate(supportAtStart, openingRoot.position);
  const rootMoving: IAutoMovieMotionHumanPreparedRoot = rootTrack(
    receiving,
    start,
    phases.end,
    fromRoot,
  );
  const upper: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanBase.entered(
    context,
    { phases },
  );
  const base: IAutoMovieMotionHumanPreparedPart = prepareHumanPart({
    tracks: [
      ...upper.tracks,
      ...(start === 0 ? [] : [rootTrack(bearing, 0, start, localRoot)]),
      {
        ...rootMoving,
        position: boardCurve([
          {
            time: start,
            point: fromRoot.position,
            rate: localRate(receivingStart, openingRoot.position, openingRate),
          },
          { time: end, point: toRoot, rate: ZERO },
        ]),
      },
      ...leadTrack.value,
      ...trailTrack.value,
    ],
    inputs,
    contacts: [
      ...upper.contacts.filter(({ part }) => part !== "leftFoot" && part !== "rightFoot"),
      ...contacts,
    ],
    events: [
      { name: "lead", time: leadOn },
      { name: "boarded", time: end },
    ],
    defaults: [clearance.use],
    ends: { kind: "standing" },
  });
  const grips: IAutoMovieMotionHumanPreparedPart[] = [];
  const errors: IAutoMovieMotionError[] = [];
  const warnings: IAutoMovieMotionError[] = [];
  for (const side of ["left", "right"] as const) {
    const target = props.hands?.[side];
    if (target === undefined) continue;
    const grip: ReturnType<typeof AutoMovieMotionHumanGrip.on> = AutoMovieMotionHumanGrip.on(
        { ...context, beneath: [...(context.beneath ?? []), base] },
        {
          phases,
          target,
          side,
          time: props.start,
          release: props.end,
          take: false,
        },
    );
    warnings.push(...(grip.warnings ?? []));
    if (grip.success) grips.push(grip.value);
    else errors.push(...grip.errors);
  }
  const value: IAutoMovieMotionHumanPreparedPart = grips.length === 0 ? base : joinHumanParts([base, ...grips]);
  const notes: Pick<IAutoMovieResult<unknown, IAutoMovieMotionError>, "warnings"> = warnings.length === 0 ? {} : { warnings };
  return errors.length === 0
    ? { success: true, value, ...notes }
    : { success: false, value, errors, ...notes };
}
