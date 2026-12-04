import type {
  AutoMovieHumanDigit,
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieHumanDigitGoal,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanWrite,
  IAutoMovieMotionPropDrive,
  IAutoMovieMotionPropHold,
  IAutoMovieMotionPropLaunch,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IWritingSplay } from "./IWritingSplay";
import type { IWritingSteadyAim } from "./IWritingSteadyAim";
import type { IWritingSteadyTool } from "./IWritingSteadyTool";
import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { composeMotionHumanAction } from "../../compose/internal/composeMotionHumanAction";
import { humanArmCarryCarried } from "../../compose/internal/humanArmCarryCarried";
import { humanArmPlannedTogether } from "../../compose/internal/humanArmPlannedTogether";
import { humanBaseUnder } from "../../compose/internal/humanBaseUnder";
import { humanHeldGrip } from "../../compose/internal/humanHeldGrip";
import { humanHeldHold } from "../../compose/internal/humanHeldHold";
import { humanTimingTransport } from "../../compose/internal/humanTimingTransport";
import { motionClockPhrase } from "../../compose/internal/motionClockPhrase";
import { motionHumanHeld } from "../../compose/internal/motionHumanHeld";
import { prepareHumanArmAnglesAngles } from "../../compose/internal/prepareHumanArmAnglesAngles";
import { prepareHumanArmReachAttitude } from "../../compose/internal/prepareHumanArmReachAttitude";
import { prepareHumanHeldPoint } from "../../compose/internal/prepareHumanHeldPoint";
import { prepareMotionIntervalProgress } from "../../compose/internal/prepareMotionIntervalProgress";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanHand } from "../../posture/internal/HumanHand";
import { prepareHeldDigits } from "../held-prop/prepareHeldDigits";
import { prepareHeldStrokeDrives } from "../held-stroke/prepareHeldStrokeDrives";
import { prepareHeldStrokeMount } from "../held-stroke/prepareHeldStrokeMount";
import { requireHeldStrokeReach } from "../held-stroke/requireHeldStrokeReach";
import { admitWritingSurface } from "./admitWritingSurface";
import { admitWritingTip } from "./admitWritingTip";
import { isWritingSurfaceStationary } from "./isWritingSurfaceStationary";
import { prepareWritingSplay } from "./prepareWritingSplay";
import { prepareWritingSteadyAim } from "./prepareWritingSteadyAim";
import { prepareWritingSteadyTool } from "./prepareWritingSteadyTool";

/*
 * Move the working point of a held tool along an authored planar stroke.
 *
 * Register the law and perform `registered("write", params)` after taking the
 * tool in the orientation used to write. The surface belongs to a fixed rigid
 * prop. A prop that supplies a frame reader declares its rigidity with
 * `hasArticulations: false`. The arm approaches and leaves the stroke with the
 * entry wrist attitude as its goal, turned about the line from the wrist to the
 * tip (which keeps the tip on the stroke) to the turn nearest it that the
 * forearm and the wrist meet on an arc of swivels at the stroke's first point
 * (`humanArmReachAttitude`). The target gives each edge time
 * proportional to its length and zero speed at each vertex, using Flash and
 * Hogan's planar minimum-jerk law (1985,
 * doi:10.1523/JNEUROSCI.05-07-01688.1985). The arm plans against that target.
 * This stages the motion of the working point. Mark making and pressure depend
 * on the scene's medium.
 */
export const write: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanWrite> =
  {
    name: "write",
    interrupts: {
      any: [
        { window: { start: "relax", end: 1 }, kind: "inertialize", entry: 0 },
      ],
    },
    plan: planWrite,
  };

/*
 * A world vertex of the path and its distance along that path from the first
 * vertex, metres.
 */
interface IVertex {
  /*
   * Point of the path in the world.
   */
  point: IAutoMovieVector3;

  /*
   * Length of the path to this point.
   */
  length: number;
}

/*
 * Plan once against the surface and the existing grip, then sample the arm
 * trajectory.
 */
function planWrite(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanWrite>,
): IAutoMovieMotionHumanActionPlan {
  const p: IAutoMovieMotionHumanWrite = context.params;
  if (p.stroke.length < 2)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "stroke",
      value: p.stroke,
      reason: "a writing stroke needs at least two planar vertices",
      fix: "give [X, Z] vertices in metres on the surface",
    });
  if (p.duration <= 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "duration",
      value: p.duration,
      reason: "a writing stroke needs a positive duration",
      fix: "give the duration of this stroke in seconds",
    });
  const side: AutoMovieHumanSide =
    p.hand ?? (context.entry.holds.left === p.tool ? "left" : "right");
  const held: IAutoMovieMotionHumanHeld.IHeld = motionHumanHeld(
    context,
    side,
    p.tool,
  );
  const tool: IAutoMovieMotionHumanPropReader = context.prop(p.tool);
  const support: IAutoMovieMotionHumanPropReader = context.prop(p.on);
  admitWritingSurface(p.tool, p.on, tool.prop, () =>
    isWritingSurfaceStationary(context, p.on, side),
  );
  const surface: IAutoMovieAffordance | undefined =
    support.prop.affordances?.find(
      (affordance: IAutoMovieAffordance): boolean =>
        affordance.id === p.surface && affordance.kind === "surface",
    );
  if (surface === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "surface",
      value: p.surface,
      feasible: {
        kind: "alternatives",
        values: (support.prop.affordances ?? [])
          .filter((a: IAutoMovieAffordance): boolean => a.kind === "surface")
          .map((a: IAutoMovieAffordance): string => a.id),
      },
      reason: `${p.on} has no writing surface called ${p.surface}`,
      fix: "name the prop's planar surface affordance",
    });

  // The surface frame turns the planar vertices into world targets once.
  const frame: IAutoMovieRigidTransform = support.frame(context.offset);
  const origin: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    frame.position,
    AutoMovieEngineQuaternion.rotateVector(
      frame.rotation,
      surface.frame.translation,
    ),
  );
  const facing: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    frame.rotation,
    surface.frame.rotation,
  );
  const vertices: IVertex[] = [];
  for (const { x, z } of p.stroke) {
    if (
      (surface.width !== undefined && Math.abs(x) > surface.width / 2) ||
      (surface.depth !== undefined && Math.abs(z) > surface.depth / 2)
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "stroke",
        value: [x, z],
        reason:
          "a stroke vertex falls outside the surface's declared rectangle",
        fix: "place the entire stroke inside the surface's width and depth",
      });
    const point: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      origin,
      AutoMovieEngineQuaternion.rotateVector(facing, { x, y: 0, z }),
    );
    const previous: IVertex | undefined = vertices.at(-1);
    const length: number =
      previous === undefined
        ? 0
        : previous.length +
          AutoMovieEngineVector3.length(
            AutoMovieEngineVector3.subtract(point, previous.point),
          );
    if (previous !== undefined && length <= previous.length)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "stroke",
        value: [x, z],
        reason: "consecutive stroke vertices must be distinct",
        fix: "remove consecutive duplicates and use surface distances",
      });
    vertices.push({ point, length });
  }
  const first: IVertex = vertices[0]!;
  const last: IVertex = vertices.at(-1)!;
  const strokeAt: (distance: number) => IAutoMovieVector3 =
    strokePoint(vertices);

  // A rigid hold composes the wrist rotation before the stored prop turn.
  // The working point is the carried tip, measured from the wrist joint.
  const toolFrame: IAutoMovieRigidTransform = tool.frame(context.entry.time);
  const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
    AutoMovieEngineQuaternion.multiply(
      toolFrame.rotation,
      AutoMovieEngineQuaternion.inverse(held.frame.rotation),
    ),
  );
  const tip: IAutoMovieMotionHumanHeld.IPointResult =
    prepareHumanHeldPoint(held)(p.tip);
  const contact: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    HumanHand.prepareOffset(context.body, side, "grip")().point,
    tip.point,
  );
  const site: IAutoMovieAffordance = held.affordances.find(
    (affordance: IAutoMovieAffordance): boolean => affordance.id === p.tip,
  )!;
  admitWritingTip(tool.prop, site);
  const entered: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    toolFrame.position,
    AutoMovieEngineQuaternion.rotateVector(
      toolFrame.rotation,
      site.frame.translation,
    ),
  );
  const tempo: number = context.tempo ?? 1;
  const writing: number = p.duration * tempo;
  const clock: IAutoMovieMotionClock = motionClockPhrase({
    prepare:
      tempo *
      humanTimingTransport(
        AutoMovieEngineVector3.length(
          AutoMovieEngineVector3.subtract(first.point, entered),
        ),
      ),
    attack: writing,
    retract:
      tempo *
      humanTimingTransport(
        AutoMovieEngineVector3.length(
          AutoMovieEngineVector3.subtract(last.point, entered),
        ),
      ),
  });
  const ready: number = clock.time("strokeStart");
  const done: number = clock.time("strokeEnd");
  const bend: IAutoMovieVector3 = AutoMovieMotionHumanBend.prepareHang(
    context.body,
    side,
  )(context.entry.posture);
  // With the other hand steadying a tool of its own, both handles turn out
  // toward their hands so the two grips stay a hand's length apart over the
  // whole stroke (`prepareWritingSplay`).
  const aim: IWritingSteadyAim | undefined =
    p.steady === undefined
      ? undefined
      : prepareWritingSteadyAim(context, p.steady, side, origin, facing);
  const turns: IWritingSplay | undefined =
    aim === undefined
      ? undefined
      : prepareWritingSplay(
          context.body,
          facing,
          {
            point: first.point,
            lever: AutoMovieEngineQuaternion.rotateVector(rotation, contact),
          },
          {
            point: aim.target,
            lever: AutoMovieEngineQuaternion.rotateVector(
              aim.rotation,
              aim.contact,
            ),
          },
          vertices.map((vertex: IVertex): IAutoMovieVector3 => vertex.point),
        );
  const asked: IAutoMovieQuaternion =
    turns === undefined
      ? rotation
      : AutoMovieEngineQuaternion.normalize(
          AutoMovieEngineQuaternion.multiply(turns.stroke, rotation),
        );
  // A turn of the hand about the line from the wrist to the tip keeps the tip
  // where the stroke puts it, so that turn is the hand's to choose: the one
  // nearest the asked attitude that the forearm's twist and the wrist meet on
  // an arc of swivels at the stroke's first point is taken at plan time
  // (`humanArmReachAttitude`; Tolani, Goswami and Badler 2000,
  // section 3.2.4), not the pick-up's attitude carried into a stroke its arm
  // meets only at an arc's edge.
  const reach: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    asked,
    contact,
  );
  const holding: IAutoMovieQuaternion = prepareHumanArmReachAttitude({
    body: context.body,
    side,
    name: "tool",
  })({
    posture: context.entry.posture,
    bend,
    requested: asked,
    axis: reach,
    wrist: (): IAutoMovieVector3 =>
      AutoMovieEngineVector3.subtract(first.point, reach),
  }).rotation;
  const lever: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    holding,
    contact,
  );
  requireHeldStrokeReach(
    context,
    side,
    vertices.map((vertex: IVertex): IAutoMovieVector3 => vertex.point),
    lever,
  );
  // The whole clock is the law's own, lengthened by a slower tempo. A
  // steadying arm is planned in the stroking arm's group, the two one
  // problem over one span (prepareWritingSteadyTool).
  const group: ReturnType<typeof humanArmPlannedTogether> =
    humanArmPlannedTogether(context.handover, true, context.tempo);
  const steadied: IWritingSteadyTool | undefined =
    p.steady === undefined
      ? undefined
      : prepareWritingSteadyTool(
          context,
          p.steady,
          side,
          origin,
          facing,
          clock,
          turns?.steady,
          group,
        );
  const arm: IAutoMovieMotionHumanPrimitive = humanArmCarryCarried({
    body: context.body,
    side,
    start: 0,
    end: clock.end,
    span: { start: 0, ready, relax: done, end: clock.end },
    together: group,
    rest: prepareHumanArmAnglesAngles(side)(context.entry.pose),
    // The mark is as wide as the tip that makes it: the stroke's point may
    // land within the radius the tip declares; a tip declaring none is a point.
    disc: site.radius ?? 0,
    weight: clock.envelope(["start", "ready"], ["relax", "end"]),
    goal: (
      _posture: IAutoMovieMotionHumanPosture,
      t: number,
    ): IAutoMovieHumanLimbGoal => ({
      point: AutoMovieEngineVector3.subtract(
        strokeAt(last.length * ((t - ready) / writing)),
        lever,
      ),
      rotation: holding,
      contact,
      bend,
    }),
  });

  // The arm trajectory takes over the existing grasp without writing new
  // finger angles or ending the hold when the stroke returns.
  const kept: IAutoMovieMotionPropHold = humanHeldHold(context, held);
  const toolDrives: IAutoMovieMotionPropDrive[] = prepareHeldStrokeDrives(
    context,
    p.tool,
    p.drive ?? [],
    clock.end,
    ready,
    done,
  );
  const digits: (
    t: number,
  ) => Partial<Record<AutoMovieHumanDigit, IAutoMovieHumanDigitGoal>> =
    prepareHeldDigits(context, held, p.drive ?? [], toolDrives);
  const base: IAutoMovieMotionHumanActionPlan = humanBaseUnder(
    context,
    clock.end,
  );
  const plan: IAutoMovieMotionHumanActionPlan = composeMotionHumanAction({
    base: {
      ...base,
      posture: (t: number): IAutoMovieMotionHumanPosture => {
        const posture: IAutoMovieMotionHumanPosture = base.posture(t);
        return {
          ...posture,
          joints: {
            ...posture.joints,
            ...kept.fingers,
            ...steadied?.hold.fingers,
          },
          digits: { ...posture.digits, ...digits(t) },
        };
      },
    },
    clock,
    primitives: steadied === undefined ? [arm] : [arm, steadied.primitive],
    contact: "strokeStart",
  });
  const end: number = done / clock.end;
  return {
    ...plan,
    contacts: [
      ...plan.contacts,
      humanHeldGrip(held),
      ...(steadied === undefined ? [] : [steadied.contact]),
    ],
    holds: [
      ...(plan.holds ?? []),
      { ...kept, start: 1 },
      ...(steadied === undefined ? [] : [{ ...steadied.hold, start: 1 }]),
    ],
    drives: toolDrives,
    launches: (p.release ?? []).map(
      (subject: string): IAutoMovieMotionPropLaunch => {
        const frame: IAutoMovieRigidTransform = context
          .prop(subject)
          .frame(context.offset + done);
        return {
          prop: subject,
          time: done,
          point: frame.position,
          velocity: { x: 0, y: 0, z: 0 },
          rotation: frame.rotation,
        };
      },
    ),
    mounts: [
      ...(p.take === undefined
        ? []
        : [prepareHeldStrokeMount(context, p.take, p.tool, end)]),
      ...(p.leave === undefined
        ? []
        : [prepareHeldStrokeMount(context, p.leave, p.on, end)]),
    ],
  };
}

/*
 * Prepare the fixed edge geometry of the arc-length track. A read selects
 * the current edge and eases between its two vertices.
 */
function strokePoint(
  path: readonly IVertex[],
): (distance: number) => IAutoMovieVector3 {
  const first: IVertex = path[0]!;
  const last: IVertex = path.at(-1)!;
  const lengths: number[] = path.map(
    (vertex: IVertex): number => vertex.length,
  );
  const edges: ((distance: number) => IAutoMovieVector3)[] = path
    .slice(1)
    .map(
      (
        end: IVertex,
        index: number,
      ): ((distance: number) => IAutoMovieVector3) => {
        const start: IVertex = path[index]!;
        const from: number = start.length;
        const to: number = end.length;
        const blend: ReturnType<typeof AutoMovieEngineVector3.prepareLerp> =
          AutoMovieEngineVector3.prepareLerp(start.point, end.point);
        const progress: ReturnType<typeof prepareMotionIntervalProgress> =
          prepareMotionIntervalProgress(from, to);
        return (distance: number): IAutoMovieVector3 =>
          blend(progress(distance));
      },
    );
  function length(index: number): number {
    return lengths[index]!;
  }
  const segment: ReturnType<typeof AutoMovieEngineKeyframeSearch.prepareSegment> =
    AutoMovieEngineKeyframeSearch.prepareSegment(
      lengths.length,
      length,
      "next",
    );
  return (distance: number): IAutoMovieVector3 => {
    if (distance <= 0) return first.point;
    if (distance >= last.length) return last.point;
    return edges[segment(distance)]!(distance);
  };
}
