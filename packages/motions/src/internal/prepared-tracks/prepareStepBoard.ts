import {
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedRoot,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanStep,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { joinHumanParts } from "../../internal/part-composition/joinHumanParts";
import { polynomialThroughReads } from "../../internal/prepared-tracks/polynomialThroughReads";
import { prepareHumanJointTrack } from "../../internal/prepared-tracks/prepareHumanJointTrack";
import { prepareHumanLegTrack } from "../../internal/prepared-tracks/prepareHumanLegTrack";
import { prepareHumanPart } from "../../internal/action-preparation/prepareHumanPart";
import { prepareHumanRootTrack } from "../../internal/prepared-tracks/prepareHumanRootTrack";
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
  if (!(0 <= start && start < leadOn && leadOn < end && end <= phases.end))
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
type Support = IAutoMovieMotionHumanContactWindow.ISupport;

type Foot = IAutoMovieMotionHumanEntryState.IFoot;

interface IBoardFrame {
  input?: string;
  support: Support;
  at(t: number): IAutoMovieMotionFrameSample;
}

interface IBoardKey {
  time: number;
  point: IAutoMovieVector3;
  rate: IAutoMovieVector3;
}

/** Bind the material support address carried by a landing target. */
function boardSupport(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTarget,
  side: AutoMovieHumanSide,
): Support {
  if (target.type === "world")
    return { kind: "ground", height: target.transform.position.y };
  if (target.type === "offset") {
    const support: Support = boardSupport(context, target.of, side);
    if (support.kind !== "prop" || target.axes !== "world") return support;
  }
  if (target.type === "root" || target.type === "site") {
    const subject: string | undefined = target.entity;
    if (subject !== undefined && subject !== context.subject) {
      context.prop(subject);
      return {
        kind: "prop",
        subject,
        ...(target.type === "site" ? { point: target.site } : {}),
      };
    }
  }
  throw siteRefusal("onto", side);
}

/** Reuse a named root or site frame already bound by a foot. */
function sameFrame(a: IAutoMovieMotionFrameTarget, b: IAutoMovieMotionFrameTarget): boolean {
  return a === b || (a.type === "root" && b.type === "root" && a.entity === b.entity) ||
    (a.type === "site" && b.type === "site" && a.entity === b.entity && a.site === b.site);
}

/** Convert an entry foot to the transform the prepared track holds. */
function footFrame(foot: Foot): IAutoMovieRigidTransform {
  return { position: foot.ankle, rotation: foot.rotation };
}

/** Sample a stationary frame. */
function still(transform: IAutoMovieRigidTransform = IDENTITY): IAutoMovieMotionFrameSample {
  return {
    transform,
    velocity: ZERO,
    angularVelocity: ZERO,
    acceleration: ZERO,
  };
}

/** A material point's world velocity on a rigid moving support. */
function pointRate(frame: IAutoMovieMotionFrameSample, point: IAutoMovieVector3): IAutoMovieVector3 {
  return AutoMovieEngineVector3.add(
    frame.velocity,
    AutoMovieEngineVector3.cross(
      frame.angularVelocity,
      AutoMovieEngineVector3.subtract(point, frame.transform.position),
    ),
  );
}

/** Subtract material motion before expressing a point rate in the carrier. */
function localRate(frame: IAutoMovieMotionFrameSample, point: IAutoMovieVector3, velocity: IAutoMovieVector3): IAutoMovieVector3 {
  return AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.inverse(frame.transform.rotation),
    AutoMovieEngineVector3.subtract(velocity, pointRate(frame, point)),
  );
}

/** Prepare exact Hermite tangents, including a carrier moving against the swing. */
function boardCurve(keys: readonly IBoardKey[]): IAutoMovieMotionHumanPreparedCurve {
  const coefficients: number[] = [];
  for (const [index, to] of keys.slice(1).entries()) {
    const from: IBoardKey = keys[index]!;
    const span: number = to.time - from.time;
    for (const axis of ["x", "y", "z"] as const) {
      const at: (u: number) => number = AutoMovieEngineMath.prepareCubicHermiteValue(
        from.point[axis],
        from.rate[axis],
        to.point[axis],
        to.rate[axis],
        span,
      );
      coefficients.push(
        ...polynomialThroughReads([at(0), at(1 / 3), at(2 / 3), at(1)], span),
      );
    }
  }
  return {
    times: keys.map(({ time }) => time),
    width: 3,
    degree: 3,
    coefficients,
  };
}

/** Retain the entry knee plane while anchoring or swinging the ankle. */
function legTrack(context: IAutoMovieMotionHumanActionContext, side: AutoMovieHumanSide, frame: IBoardFrame, start: number, end: number, from: IAutoMovieRigidTransform, to?: IAutoMovieRigidTransform, land: number = end): IAutoMovieMotionHumanPreparedLimb {
  return prepareHumanLegTrack(context, {
    side,
    start,
    end,
    ...(frame.input === undefined ? {} : { input: frame.input }),
    keys: [
      {
        type: "stop",
        time: start,
        ankle: from.position,
        rotation: from.rotation,
      },
      ...(to === undefined ? [] : [{ type: "stop" as const, time: land, ankle: to.position, rotation: to.rotation }]),
    ],
  });
}

/** Keep root attitude relative to the frame that carries it. */
function rootTrack(frame: IBoardFrame, start: number, end: number, pose: IAutoMovieRigidTransform): IAutoMovieMotionHumanPreparedRoot {
  return prepareHumanRootTrack({
    start,
    end,
    ...(frame.input === undefined ? {} : { input: frame.input }),
    position: [{ type: "stop", time: start, value: pose.position }],
    rotation: [{ type: "stop", time: start, value: pose.rotation }],
  });
}

/** Apply the same short-step reach bound as the named dock crossing. */
function assertReach(side: AutoMovieHumanSide, distance: number, maximum: number): void {
  if (distance <= maximum) return;
  throw new AutoMovieMotionHumanRefusal({
    kind: "reach",
    axis: "onto",
    value: distance,
    feasible: { kind: "range", minimum: 0, maximum, unit: "m" },
    reason: `the ${side} landing lies ${distance} m from its take-off`,
    fix: "bring the landing closer to the take-off at the boarding instants",
  });
}

/** Explain the material-frame requirement. */
function siteRefusal(axis: string, side: AutoMovieHumanSide): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "affordance",
    axis,
    value: side,
    reason: `the ${side} foot needs a world or prop support`,
    fix: "use a world point, a prop root or a prop site, optionally with a local offset",
  });
}

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const IDENTITY: IAutoMovieRigidTransform = {
  position: ZERO,
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};
