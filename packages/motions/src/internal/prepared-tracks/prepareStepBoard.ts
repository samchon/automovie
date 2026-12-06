import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedRoot,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanStep,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { joinHumanParts } from "../part-composition/joinHumanParts";
import { prepareHumanJointTrack } from "./prepareHumanJointTrack";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanFootRotation } from "../foot-support/HumanFootRotation";
import { humanFootHeading } from "../foot-support/humanFootHeading";
import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import { prepareHumanFootOffset } from "../jump/prepareHumanFootOffset";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanEntry } from "../../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanGrip } from "../../authoring/AutoMovieMotionHumanGrip";
import { ZERO } from "../reference-frames/ZERO";
import type { Support } from "./prepare-step-board/Support";
import type { IBoardFrame } from "./prepare-step-board/IBoardFrame";
import { boardSupport } from "./prepare-step-board/boardSupport";
import { sameFrame } from "./prepare-step-board/sameFrame";
import { footFrame } from "./prepare-step-board/footFrame";
import { still } from "./prepare-step-board/still";
import { pointRate } from "./prepare-step-board/pointRate";
import { localRate } from "./prepare-step-board/localRate";
import { boardCurve } from "./prepare-step-board/boardCurve";
import { legTrack } from "./prepare-step-board/legTrack";
import { rootTrack } from "./prepare-step-board/rootTrack";
import { assertReach } from "./prepare-step-board/assertReach";
import { siteRefusal } from "./prepare-step-board/siteRefusal";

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
): IAutoMovieMotionHumanPreparedPart {
  const { phases }: typeof props = props;
  const start: number = phases.time(props.start);
  const leadOn: number = phases.time(props.time);
  const end: number = phases.time(props.end);
  if (start < 0 || leadOn <= start || end <= leadOn || phases.end < end)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter", axis: "time", value: leadOn,
      reason: "the leading landing must follow the first lift and precede the trailing landing",
      fix: "order start, time and end within the phases",
    });
  AutoMovieMotionHumanEntry.base(context, ["standing"]);
  AutoMovieMotionHumanEntry.planted(context);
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
  function source(side: AutoMovieHumanSide): IBoardFrame {
    const support: Support = context.entry.supports.find(({ part }) => part === `${side}Foot`)?.support ?? { kind: "ground" };
    if (support.kind === "ground") return bind(undefined, support);
    if (support.kind !== "prop") throw siteRefusal("from", side);
    return bind(
      support.point === undefined
        ? { type: "root", entity: support.subject }
        : { type: "site", entity: support.subject, site: support.point },
      support,
    );
  }
  function destination(side: AutoMovieHumanSide): IBoardFrame {
    const target: IAutoMovieMotionFrameTarget = props.onto[side];
    return bind(target, boardSupport(context, target, side));
  }
  const from: Record<AutoMovieHumanSide, IBoardFrame> = {
    left: source("left"),
    right: source("right"),
  };
  const onto: Record<AutoMovieHumanSide, IBoardFrame> = {
    left: destination("left"),
    right: destination("right"),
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
  function step(side: AutoMovieHumanSide, lift: number, land: number, launch: IAutoMovieMotionFrameSample, receive: IAutoMovieMotionFrameSample): IAutoMovieMotionHumanPreparedTrack[] {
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
    assertReach(side, span, maxStep);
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
    return [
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
    ];
  }
  const leadTrack: IAutoMovieMotionHumanPreparedTrack[] = step(
    lead,
    start,
    leadOn,
    leadingLaunch,
    landAtLead,
  );
  const trailTrack: IAutoMovieMotionHumanPreparedTrack[] = step(
    trail,
    trailOff,
    end,
    trailingLaunch,
    landAtTrail,
  );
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
      ...leadTrack,
      ...trailTrack,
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
  for (const side of ["left", "right"] as const) {
    const target = props.hands?.[side];
    if (target === undefined) continue;
    grips.push(
      AutoMovieMotionHumanGrip.on(
        { ...context, beneath: [...(context.beneath ?? []), base] },
        {
          phases,
          target,
          side,
          time: props.start,
          release: props.end,
          take: false,
        },
      ),
    );
  }
  return joinHumanParts([base, ...grips]);
}
