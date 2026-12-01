import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanAidWalk,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanMountRider,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSupport,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { standQuietKey } from "../../compose/locomotion/standQuietKey";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanMountRider } from "./HumanMountRider";
import { humanAidWalkGrip } from "./humanAidWalkGrip";
import { humanAidWalkSteps } from "./humanAidWalkSteps";
import { supportContactOnFloors } from "../../compose/locomotion/supportContact";
import { planSupport } from "../../compose/locomotion/support";

/*
 * A floor-aid gait with an explicit prop curve and body fitting on the same
 * clock.
 *
 * A walker advances while both feet support the actor. A cane or crutch
 * advances during the opposite foot's swing. The parked aid stays fixed. The
 * screen orders are based on measured aid and foot contacts in [Thies et
 * al.](https://pmc.ncbi.nlm.nih.gov/articles/PMC7057469/) and [Kang et
 * al.](https://pmc.ncbi.nlm.nih.gov/articles/PMC7506684/).
 *
 * Each station's `seconds` is the author's, so the speed is its distance over
 * them; no natural value is defined (provisional, missing a study of aided
 * walking speed): choose 0.6 m/s or slower for a frail walker (Studenski et al.
 * 2011, the speed below which an older adult is frail). The opening stance
 * takes a quarter of the first station's time.
 *
 * The stations' seconds and the aid's track are the author's at every skill.
 * Within a cane or crutch station a novice stands on both feet while the aid
 * leads before stepping, a skilled user steps with the aid, and the seed
 * varies how the two steps share the station. With every aid, where each foot
 * lands about its mark scatters by skill and seed (`humanAidWalkSteps`).
 */
export const HumanAidWalk: IAutoMovieMotionHumanAidWalk.ILaw = {
  name: "aidWalk",
  interrupts: {},

  // Stage the aid through the normal rigid prop track callback.
  track: (
    start: IAutoMovieRigidTransform,
    params: IAutoMovieMotionHumanAidWalk,
    offset: number = 0,
  ): ((t: number) => IAutoMovieRigidTransform) => {
    const { moves }: ITrajectory = trajectory(start, params);
    const frameAt: (t: number) => IAutoMovieRigidTransform = prepareFrameAt(
      moves,
      start,
    );
    return (t: number): IAutoMovieRigidTransform => frameAt(t - offset);
  },
  plan: (
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanAidWalk>,
  ): IAutoMovieMotionHumanActionPlan => {
    const { params, body }: typeof context = context;
    const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
    const prop: ReturnType<typeof context.prop> = context.prop(params.prop);
    const start: IAutoMovieRigidTransform = prop.frame(context.start);
    const affordances: readonly IAutoMovieAffordance[] =
      prop.prop.affordances ?? [];
    const tip: IAutoMovieAffordance | undefined = affordances.find(
      (affordance: IAutoMovieAffordance): boolean =>
        affordance.id === "tip" && affordance.kind === "surface",
    );
    if (tip === undefined)
      return refuse("prop", params.prop, "the placed aid has no floor tip");
    const footOffset: IAutoMovieVector3 =
      AutoMovieEngineQuaternion.rotateVector(
        start.rotation,
        tip.frame.translation,
      );
    if (Math.abs(start.position.y + footOffset.y) > FLOOR)
      return refuse("prop", params.prop, "the aid does not start on its floor");
    const walker: boolean = params.kind === "walker";
    const side: AutoMovieHumanSide =
      params.kind === "walker" ? "left" : (params.hand ?? "right");
    const lead: AutoMovieHumanSide = walker
      ? "left"
      : side === "left"
        ? "right"
        : "left";
    const trail: AutoMovieHumanSide = lead === "left" ? "right" : "left";
    const sides: readonly AutoMovieHumanSide[] = walker
      ? ["left", "right"]
      : [side];
    const { ready, moves }: ITrajectory = trajectory(start, params);
    const frameAt: (t: number) => IAutoMovieRigidTransform = prepareFrameAt(
      moves,
      start,
    );
    const initial: readonly IAutoMovieVector3[] = supportContactOnFloors(
      body,
      entry,
      [`${lead}Foot`, `${trail}Foot`],
    );
    // The feet turn with the aid about the entry station, or about their own
    // midpoint when the walk gives none.
    const center: IAutoMovieVector3 =
      params.origin ??
      AutoMovieEngineVector3.lerp(initial[0]!, initial[1]!, 0.5);
    const prefer: IAutoMovieMotionHumanSupport.IStance["prefer"] =
      standQuietKey(body);
    let leadAt: IAutoMovieVector3 = initial[0]!;
    let trailAt: IAutoMovieVector3 = initial[1]!;
    let leading: IAutoMovieMotionHumanSupport.IContact = foot(lead, leadAt);
    let trailing: IAutoMovieMotionHumanSupport.IContact = foot(trail, trailAt);
    const stances: IAutoMovieMotionHumanSupport.IStance[] = [
      {
        contacts: [leading, trailing],
        seconds: ready,
        event: "aidReady",
        prefer,
      },
    ];
    let turn: number = 0;
    for (const [index, station] of params.stations.entries()) {
      const heading: number = station.turn ?? 0;
      const next: IAutoMovieVector3 = AutoMovieEngineVector3.add(center, {
        x: station.x,
        y: 0,
        z: station.z,
      });
      const rotation: IAutoMovieQuaternion =
        AutoMovieEngineQuaternion.fromAxisAngle(UP, heading);
      // The station's authored seconds split by skill and seed between both
      // feet, the lead step and the trailing step, each step landing with
      // its endpoint scatter (`humanAidWalkSteps`).
      const steps: humanAidWalkSteps.ISteps = humanAidWalkSteps(
        context,
        walker,
        index,
        station.seconds,
      );
      if (steps.settle > 0)
        stances.push({
          contacts: [leading, trailing],
          seconds: steps.settle,
          turn,
          prefer,
        });
      leadAt = humanAidWalkSteps.land(
        context,
        index,
        lead,
        leadAt,
        AutoMovieEngineVector3.add(
          next,
          AutoMovieEngineQuaternion.rotateVector(
            rotation,
            AutoMovieEngineVector3.subtract(initial[0]!, center),
          ),
        ),
        steps.lead,
      );
      leading = foot(lead, leadAt);
      stances.push({
        contacts: [leading, trailing],
        seconds: steps.lead,
        turn: heading,
        prefer,
      });
      trailAt = humanAidWalkSteps.land(
        context,
        index,
        trail,
        trailAt,
        AutoMovieEngineVector3.add(
          next,
          AutoMovieEngineQuaternion.rotateVector(
            rotation,
            AutoMovieEngineVector3.subtract(initial[1]!, center),
          ),
        ),
        steps.trail,
      );
      trailing = foot(trail, trailAt);
      stances.push({
        contacts: [leading, trailing],
        seconds: steps.trail,
        turn: heading,
        prefer,
      });
      const pause: IAdvance["pause"] = moves[index]!.pause;
      if (pause !== undefined)
        stances.push({
          contacts: [leading, trailing],
          seconds: pause.end - pause.start,
          turn: heading,
          prefer,
        });
      turn = heading;
    }

    // Both hands brace on a walker's frame through the walk, so its keys keep
    // the trunk level instead of rolling it over each stance foot.
    const plan: IAutoMovieMotionHumanActionPlan = planSupport(
      {
        ...context,
        params: { stances },
      },
      undefined,
      walker,
    );
    const samples: number[] = [
      ready,
      plan.duration,
      ...plan.events.map(
        (event: IAutoMovieMotionEvent): number => event.share * plan.duration,
      ),
    ].filter(
      (value: number, at: number, list: readonly number[]): boolean =>
        list.indexOf(value) === at,
    );
    const events: IAutoMovieMotionEvent[] = [...plan.events];
    for (const [index, move] of moves.entries()) {
      events.push({
        name: `aidPlant${index + 1}`,
        share: move.end / plan.duration,
      });
      for (const u of [0, 0.25, 0.5, 0.75, 1])
        if (!samples.includes(move.start + u * (move.end - move.start)))
          samples.push(move.start + u * (move.end - move.start));
      if (move.pause !== undefined) {
        const { start: halted, end: resumed }: IAdvance.IPause = move.pause;
        events.push(
          { name: `aidPause${index + 1}`, share: halted / plan.duration },
          { name: `aidResume${index + 1}`, share: resumed / plan.duration },
        );
        for (const u of [0, 0.25, 0.5, 0.75, 1])
          if (!samples.includes(halted + u * (resumed - halted)))
            samples.push(halted + u * (resumed - halted));
      }
    }
    const stations: humanAidWalkGrip.IStation[] = [];
    for (const t of samples) {
      const intended: IAutoMovieRigidTransform = frameAt(t);
      const actual: IAutoMovieRigidTransform = prop.frame(context.start + t);
      if (
        AutoMovieEngineVector3.distance(actual.position, intended.position) >
          FLOOR ||
        AutoMovieEngineQuaternion.angle(actual.rotation, intended.rotation) > 1
      )
        return refuse(
          "prop",
          params.prop,
          "the staged track disagrees with the aid's authored floor stations",
        );
      if (t >= ready)
        stations.push({
          frame: intended,
          body: plan.posture(t),
        });
    }

    const hands: readonly humanAidWalkGrip.IHand[] = humanAidWalkGrip.fit(
      body,
      entry,
      params.prop,
      prop.prop.shapes ?? [],
      affordances,
      start,
      params.kind,
      sides,
      stations,
      refuse,
    );

    const stage: IAutoMovieMotionHumanActionPlan["posture"] = (
      t,
      channels,
      projection,
    ): IAutoMovieMotionHumanPosture => {
      const base: IAutoMovieMotionHumanPosture = plan.posture(
        t,
        channels,
        projection,
      );
      const frame: IAutoMovieRigidTransform = frameAt(t);
      const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...base.limbs };
      const joints: IAutoMovieMotionHumanPosture["joints"] = { ...base.joints };
      const weight: number = AutoMovieEngineMotionSampling.minimumJerkShare(
        Math.min(1, Math.max(0, t / ready)),
      );
      for (const hand of hands) {
        const held: IAutoMovieMotionHumanMountRider.IHoldResult =
          HumanMountRider.hold(
            body,
            hand.side,
            base,
            humanAidWalkGrip.target(
              hand.affordance,
              frame,
              hand.offset,
              hand.angle,
              hand.palm,
            ),
            weight,
            hand.digits,
          );
        if (hand.side === "left") limbs.leftArm = held.arm;
        else limbs.rightArm = held.arm;
        Object.assign(joints, held.fingers);
      }
      return { ...base, joints, limbs };
    };

    return {
      ...plan,
      posture: stage,
      yields: ["head"],
      contacts: [
        ...plan.contacts,
        ...hands.map(
          (
            hand: humanAidWalkGrip.IHand,
          ): IAutoMovieMotionHumanContactWindow => ({
            part: `${hand.side}Hand`,
            kind: "grip",
            from: ready / plan.duration,
            to: 1,
            support: { kind: "prop", subject: params.prop, carries: false },
          }),
        ),
      ],
      events: events.sort(
        (a: IAutoMovieMotionEvent, b: IAutoMovieMotionEvent): number =>
          a.share - b.share,
      ),
    };
  },
};

/*
 * The prop's visible lift for authored film clearance, metres.
 */
const LIFT: number = 0.04;

/*
 * Support alignment of the aid to the floor, in metres.
 */
const FLOOR: number = 0.01;

/*
 * Fixed world vertical for floor, pivot and grip reads.
 */
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/*
 * Name the aid or route setting that prevents motion.
 */
function refuse(axis: string, value: unknown, reason: string): never {
  throw new AutoMovieMotionHumanRefusal({
    kind: "affordance",
    axis,
    value,
    reason,
    fix: "place the declared aid on the floor, with reachable grips and stations",
  });
}

/*
 * Keep the named planted foot when its other foot makes the next step.
 */
function foot(
  side: AutoMovieHumanSide,
  at: IAutoMovieVector3,
): IAutoMovieMotionHumanSupport.IContact {
  return {
    part: `${side}Foot`,
    kind: "bear",
    target: { kind: "point", frame: "world", at, normal: UP },
  };
}

/*
 * Resolve the same lift, touchdown and stationary windows for prop and body.
 */
function trajectory(
  start: IAutoMovieRigidTransform,
  props: IAutoMovieMotionHumanAidWalk,
): ITrajectory {
  const first: IAutoMovieMotionHumanAidWalk.IStation | undefined =
    props.stations[0];
  if (first === undefined)
    return refuse("stations", 0, "an aided route needs at least one station");
  const ready: number = first.seconds / 4;
  const walker: boolean = props.kind === "walker";
  let t: number = ready;
  let old: IAutoMovieRigidTransform = start;
  const moves: IAdvance[] = [];
  for (const [index, station] of props.stations.entries()) {
    const heading: number = station.turn ?? 0;
    if (station.seconds <= 0)
      return refuse("stations", index, "the station time must be positive");
    const duration: number = station.seconds / (walker ? 3 : 2);
    // The aid moves rigidly with the walker: displaced by the station and
    // turned about the entry station (`origin`), or about its own staged
    // frame when none is given: p' = p + d + (R - I)(p - origin).
    const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.fromAxisAngle(
      UP,
      heading,
    );
    const pivot: IAutoMovieVector3 = props.origin ?? start.position;
    const pose: IAutoMovieRigidTransform = {
      position: AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.add(pivot, {
          x: station.x,
          y: 0,
          z: station.z,
        }),
        AutoMovieEngineQuaternion.rotateVector(
          turn,
          AutoMovieEngineVector3.subtract(start.position, pivot),
        ),
      ),
      rotation: AutoMovieEngineQuaternion.multiply(turn, start.rotation),
    };
    const parked: number = t + station.seconds;
    const pause: number = AutoMovieMotionHumanRefusal.Bound.within(
      "pause",
      station.pause ?? 0,
      0,
      Number.MAX_VALUE,
      "s",
    );
    const next: number = parked + pause;
    if (pause > 0 && next <= parked)
      return refuse("pause", pause, "the hold must advance the route clock");
    moves.push({
      start: t,
      end: t + duration * (walker ? 1 : 2 / 3),
      floor: [old, pose],
      pause: pause === 0 ? undefined : { start: parked, end: next },
    });
    old = pose;
    t = next;
  }
  return { ready, moves };
}

/*
 * Read the supported prop pose or its single minimum-jerk swing between
 * placements.
 */
function prepareFrameAt(
  moves: readonly IAdvance[],
  start: IAutoMovieRigidTransform,
): (t: number) => IAutoMovieRigidTransform {
  return (t: number): IAutoMovieRigidTransform => {
    let stable: IAutoMovieRigidTransform = start;
    for (const move of moves) {
      if (t < move.start) return stable;
      if (t < move.end) {
        const u: number = (t - move.start) / (move.end - move.start);
        const blend: number = AutoMovieEngineMotionSampling.minimumJerkShare(u);
        const position: IAutoMovieVector3 = AutoMovieEngineVector3.lerp(
          move.floor[0].position,
          move.floor[1].position,
          blend,
        );
        const height: number = AutoMovieEngineMotionSampling.minimumJerkShare(
          2 * Math.min(u, 1 - u),
        );
        return {
          position: { ...position, y: position.y + LIFT * height },
          rotation: AutoMovieEngineQuaternion.slerp(
            move.floor[0].rotation,
            move.floor[1].rotation,
            blend,
          ),
        };
      }
      stable = move.floor[1];
    }
    return stable;
  };
}

/*
 * One prop advance and the floor poses it joins, in film seconds and world
 * metres.
 */
interface IAdvance {
  /*
   * Lift begins.
   */
  start: number;

  /*
   * The next tip becomes planted.
   */
  end: number;

  /*
   * Start and finish floor poses.
   */
  floor: readonly [IAutoMovieRigidTransform, IAutoMovieRigidTransform];

  /*
   * The optional hold after both feet reach this station.
   */
  pause: IAdvance.IPause | undefined;
}

/*
 * The hold after an advance, in seconds from the action's start.
 */
namespace IAdvance {
  export interface IPause {
    /*
     * Both feet reach the station.
     */
    start: number;

    /*
     * The route clock goes on.
     */
    end: number;
  }
}

/*
 * The aid's trajectory: when the body is ready and each advance after it.
 */
interface ITrajectory {
  /*
   * Seconds from the action's start of the opening stance that settles the
   * grip, a quarter of the first station's time; the first advance begins
   * then.
   */
  ready: number;

  /*
   * Each aid advance in order.
   */
  moves: readonly IAdvance[];
}
