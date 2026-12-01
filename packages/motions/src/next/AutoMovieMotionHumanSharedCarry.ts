import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanSharedCarry,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBox,
  IAutoMoviePhysicalShapeCapsule,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../chain/AutoMovieMotionHumanChain";
import { motionHumanSharedCarry } from "../compose/internal/motionHumanSharedCarry";
import { ExerciseKey } from "../exercise/internal/ExerciseKey";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanPerformance } from "../perform/AutoMovieMotionHumanPerformance";
import { HumanPropFrame } from "../perform/internal/HumanPropFrame";
import { HumanFoot } from "../posture/internal/HumanFoot";
import { HumanHand } from "../posture/internal/HumanHand";
import { HumanMaterialContact } from "../posture/internal/HumanMaterialContact";
import { mixHumanPosture } from "../posture/internal/mixHumanPosture";

/**
 * A stock episode stages two grounded actors taking the opposite round handles
 * of a rigid carton, lifting it together, walking it along a shallow trajectory,
 * lowering it onto a receiver and opening their hands at separate authored
 * times.
 */
export namespace AutoMovieMotionHumanSharedCarry {
  /**
   * Prepare the independent approaches and pickups, the shared lift, carried
   * walk and lowering, and both release poses on the same film clock. Start
   * both returned chains at film zero and append ordinary follow-up actions,
   * such as each actor's departure, to either chain.
   *
   * Each actor walks the carton's trajectory carried rigidly from where that actor
   * stands at its grip, so both walks turn with the carton. The carton follows
   * the line between the two walking pelvises, so an actor who arrives first
   * stands while the other finishes and the carton pivots with them. A late
   * actor's `wait` delays only that actor's approach; the lift waits for the
   * later grip.
   *
   * @param input The carton, both actors, supporting faces and trajectory.
   * @returns Two role chains, their law, and the episode to register with the
   *   performance's `sharedCarry` input.
   * @throws {AutoMovieMotionHumanRefusal} When the id is empty, both roles name
   *   one actor or one handle, the carton has no rigid box collider, the
   *   trajectory's duration or rise is not positive, a wait or release time is
   *   negative, a carrier's feet are not settled at closure, or a material fit,
   *   reach, arrival, carried span or placed grip cannot support the authored
   *   trajectory.
   */
  export function stage(
    input: IAutoMovieMotionHumanSharedCarry.IStage,
  ): AutoMovieMotionHumanSharedCarry.IStaged {
    const { prop, carriers, trajectory }: IAutoMovieMotionHumanSharedCarry.IStage =
      input;
    if (input.id.length === 0)
      throw refusal("id", "name the shared carry episode");
    if (
      carriers[0].performer.subject === carriers[1].performer.subject ||
      carriers[0].handle === carriers[1].handle
    ) {
      throw refusal("carriers", "use two actors on distinct named handles");
    }
    const box: Box | undefined = boxOf(prop);
    if (box === undefined)
      throw refusal("prop", "the carried prop needs a rigid box collider");
    if (trajectory.duration <= 0 || trajectory.rise <= 0)
      throw refusal(
        trajectory.duration <= 0 ? "duration" : "rise",
        "give a positive value for the carry trajectory",
      );
    const home: IAutoMovieMotionHumanPropReader = staticSupport(input.start);
    const receiver: IAutoMovieMotionHumanPropReader = staticSupport(input.end);
    fit(box, prop.frame, home, input.start.point, 0);
    fit(box, trajectory.to, receiver, input.end.point, 0);

    // First pass: each actor's own approach and grip closure.
    const closures: readonly [IAcquisition, IAcquisition] = [
      acquire(input.seed, input.id, prop, carriers[0]),
      acquire(input.seed, input.id, prop, carriers[1]),
    ];
    const from: number = Math.min(closures[0].closed, closures[1].closed);
    // The carton leaves its support only once the later actor has closed.
    const lift: number = Math.max(closures[0].closed, closures[1].closed);
    const travelStart: number = lift + trajectory.duration;

    // Second pass: each actor holds until the shared lift ends, then walks
    // the trajectory carried from its own grip stance.
    const turn: number =
      heading(trajectory.to.rotation) - heading(prop.frame.rotation);
    const actors: readonly [IAcquisition, IAcquisition] = [
      travel(input.seed, prop, closures[0], trajectory, turn, travelStart),
      travel(input.seed, prop, closures[1], trajectory, turn, travelStart),
    ];
    const travelEnd: number = Math.max(actors[0].arrived, actors[1].arrived);
    const settled: number = travelEnd + trajectory.duration;
    // The arm planner refines at most five seconds of shared trajectory.
    if (settled - lift > SPAN)
      throw refusal(
        "trajectory",
        `the lift, carried walk and lowering take ${(settled - lift).toFixed(2)} s, more than the ${SPAN} s a shared carry spans`,
      );

    const raised: IAutoMovieVector3 = {
      ...prop.frame.position,
      y: prop.frame.position.y + trajectory.rise,
    };
    function roots(
      seconds: number,
    ): readonly [IAutoMovieVector3, IAutoMovieVector3] {
      return [root(actors[0], seconds), root(actors[1], seconds)];
    }
    const [first0, second0]: readonly [IAutoMovieVector3, IAutoMovieVector3] =
      roots(travelStart);
    const middle0: IAutoMovieVector3 = AutoMovieEngineVector3.lerp(
      first0,
      second0,
      0.5,
    );
    const line0: number = Math.atan2(
      second0.x - first0.x,
      second0.z - first0.z,
    );
    // The carried frame rides the two pelvises: their midpoint carries the
    // carton and the line between them turns it about the vertical.
    function carriedAt(seconds: number): IAutoMovieRigidTransform {
      const [first, second]: readonly [IAutoMovieVector3, IAutoMovieVector3] =
        roots(seconds);
      const middle: IAutoMovieVector3 = AutoMovieEngineVector3.lerp(
        first,
        second,
        0.5,
      );
      const yaw: number =
        Math.atan2(second.x - first.x, second.z - first.z) - line0;
      const spin: IAutoMovieQuaternion =
        AutoMovieEngineQuaternion.fromAxisAngle(UP, (yaw * 180) / Math.PI);
      const offset: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        spin,
        AutoMovieEngineVector3.subtract(raised, middle0),
      );
      return {
        position: {
          x: middle.x + offset.x,
          y: raised.y,
          z: middle.z + offset.z,
        },
        rotation: AutoMovieEngineQuaternion.normalize(
          AutoMovieEngineQuaternion.multiply(spin, prop.frame.rotation),
        ),
      };
    }
    const arrival: IAutoMovieRigidTransform = carriedAt(travelEnd);
    const miss: number = Math.hypot(
      arrival.position.x - trajectory.to.position.x,
      arrival.position.z - trajectory.to.position.z,
    );
    if (miss > ARRIVAL)
      throw refusal(
        "trajectory",
        `the carriers' arrival leaves the carton ${miss.toFixed(3)} m from its receiving mark`,
      );
    function path(seconds: number): IAutoMovieRigidTransform {
      if (seconds <= lift) return prop.frame;
      if (seconds <= travelStart) {
        const share: number = AutoMovieEngineMotionSampling.minimumJerkShare(
          (seconds - lift) / trajectory.duration,
        );
        return {
          position: AutoMovieEngineVector3.lerp(
            prop.frame.position,
            raised,
            share,
          ),
          rotation: prop.frame.rotation,
        };
      }
      if (seconds <= travelEnd) return carriedAt(seconds);
      if (seconds >= settled) return trajectory.to;
      const share: number = AutoMovieEngineMotionSampling.minimumJerkShare(
        (seconds - travelEnd) / trajectory.duration,
      );
      return {
        position: AutoMovieEngineVector3.lerp(
          arrival.position,
          trajectory.to.position,
          share,
        ),
        rotation: AutoMovieEngineQuaternion.slerp(
          arrival.rotation,
          trajectory.to.rotation,
          share,
        ),
      };
    }
    // The solver uses each actual grip socket in the prop frame. The
    // original model's named contact remains the centre of its material rail.
    const points: Record<string, IAutoMovieMotionHumanProp.IPointsEntry> = {
      ...prop.points,
    };
    for (const actor of actors)
      points[actor.role.handle] = {
        ...points[actor.role.handle]!,
        point: actor.grip.position,
      };
    const carried: IAutoMovieMotionHumanSharedCarry.IPrepared = prepareTrajectory({
      prop: { ...prop, points },
      carriers: [carrier(actors[0]), carrier(actors[1])],
      from: lift,
      to: settled,
      path,
    });
    const roles: IAutoMovieMotionHumanSharedCarry.IPreparedEpisode["roles"] = [
      placed(actors[0], settled),
      placed(actors[1], settled),
    ];
    const episode: IAutoMovieMotionHumanSharedCarry.IPreparedEpisode = {
      prop: prop.subject,
      from,
      settled,
      to: Math.max(roles[0].to, roles[1].to),
      frame: path,
      roles,
    };
    const name: string = "sharedCarry/" + input.id;
    const law: IAutoMovieMotionHumanActionLaw = {
      name,
      interrupts: {},
      plan: (
        context: IAutoMovieMotionHumanActionContext,
      ): IAutoMovieMotionHumanActionPlan => {
        const i: 0 | 1 | undefined =
          context.subject === roles[0].subject
            ? 0
            : context.subject === roles[1].subject
              ? 1
              : undefined;
        if (i === undefined)
          throw refusal(
            "carriers",
            "assign the law to one of the prepared actors",
          );
        // The prepared trajectory assumed the staged supports; the first role
        // checks them against the placed scene once.
        if (i === 0) {
          const actual: Box | undefined = boxOf(
            context.prop(prop.subject).prop,
          );
          if (actual === undefined)
            throw refusal(
              "prop",
              "supply the rigid carton collider in the placed scene",
            );
          fit(
            actual,
            prop.frame,
            context.prop(input.start.prop.subject),
            input.start.point,
            0,
          );
          fit(
            actual,
            trajectory.to,
            context.prop(input.end.prop.subject),
            input.end.point,
            settled,
          );
        }
        return rolePlan(
          context,
          actors[i],
          roles[i],
          episode,
          lift,
          carried.postures[i],
        );
      },
    };
    return {
      episode,
      law,
      chains: [
        AutoMovieMotionHumanChain.subject(roles[0].subject).registered(
          name,
          {},
          roles[0].anchor,
        ),
        AutoMovieMotionHumanChain.subject(roles[1].subject).registered(
          name,
          {},
          roles[1].anchor,
        ),
      ],
    };
  }

  /** Both role chains prepared at film zero on the same registering performance. */
  export interface IStaged {
    /** Episode record for the performance input's shared carry list. */
    episode: IAutoMovieMotionHumanSharedCarry.IPreparedEpisode;

    /** The common registered law of the two role chains. */
    law: IAutoMovieMotionHumanActionLaw;

    /** The two roles in input order. Each can take normal following actions. */
    chains: readonly [AutoMovieMotionHumanChain, AutoMovieMotionHumanChain];
  }
}

type Capsule = IAutoMoviePhysicalShapeCapsule;
type Box = IAutoMoviePhysicalShapeBox;
type Bones = ReturnType<IAutoMovieMotionHumanPerformerReader["bones"]>;
type VerifyDisplayed = NonNullable<
  IAutoMovieMotionHumanActionPlan["verifyDisplayed"]
>;

/** One actor's private take: approach, grip closure and, later, the walk. */
interface IAcquisition {
  role: IAutoMovieMotionHumanSharedCarry.IStageRole;
  film: AutoMovieMotionHumanPerformance;
  anchor: string;
  closed: number;
  arrived: number;
  grip: IAutoMovieRigidTransform;
}

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const SPAN: number = 5;
const PAD_LIMIT: number = 0.004;
const WITHDRAW: number = 0.28;
const EPSILON: number = 1e-6;
/*
 * How far the carriers' arrival may leave the carton from its receiving mark
 * before the lowering, metres: the lowering absorbs it (provisional).
 */
const ARRIVAL: number = 0.05;
/*
 * The longest an actor stands after arriving, seconds; the role plan reads
 * only up to its release and withdrawal.
 */
const AFTER: number = 30;

// The prop's single rigid box collider.
function boxOf(prop: IAutoMovieMotionHumanProp): Box | undefined {
  return prop.shapes?.find(
    (shape: IAutoMoviePhysicalShape): shape is Box => shape.kind === "box",
  );
}

// A rotation's heading about +Y, radians: where it turns +Z.
function heading(rotation: IAutoMovieQuaternion): number {
  const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    rotation,
    { x: 0, y: 0, z: 1 },
  );
  return Math.atan2(forward.x, forward.z);
}

// A horizontal point turned about +Y by `yaw` radians.
function turned(point: IAutoMovieVector3, yaw: number): IAutoMovieVector3 {
  const c: number = Math.cos(yaw);
  const s: number = Math.sin(yaw);
  return { x: c * point.x + s * point.z, y: 0, z: -s * point.x + c * point.z };
}

// An actor's displayed pelvis in its private take.
function root(actor: IAcquisition, seconds: number): IAutoMovieVector3 {
  return actor.film.posture(actor.role.performer.subject, seconds).root;
}

/*
 * Plan one actor's ordinary pickup of the resting carton in a private take,
 * so the shared trajectory starts from the grip that actor actually closes. The
 * displayed finger pads must sit on the handle's rail and both soles on the
 * actor's floor at closure.
 */
function acquire(
  seed: string,
  id: string,
  prop: IAutoMovieMotionHumanProp,
  role: IAutoMovieMotionHumanSharedCarry.IStageRole,
): IAcquisition {
  const {
    performer,
    hand,
    handle,
  }: IAutoMovieMotionHumanSharedCarry.IStageRole = role;
  const wait: number = role.wait ?? 0;
  const releaseAfter: number = role.releaseAfter ?? 0.08;
  if (wait < 0 || releaseAfter < 0)
    throw refusal("clock", "give non-negative waits and release times");
  const rail: Capsule | undefined = materialRail(prop, handle);
  if (rail === undefined)
    throw refusal(
      "handle",
      "name a round handle centred on its material collider",
    );
  const film: AutoMovieMotionHumanPerformance = take(
    seed,
    prop,
    role,
    (chain: AutoMovieMotionHumanChain): AutoMovieMotionHumanChain =>
      chain.stand({ hold: 0.2 }),
  );
  const closed: number = film.instant({ of: "acquire", event: "gripClosed" });
  const bones: Bones = film.bones(performer.subject, closed);
  requirePads(role, rail, prop.frame, bones);
  for (const side of ["left", "right"] as const) {
    const ankle: IAutoMovieResolvedBone = bones.get(
      side === "left" ? "leftFoot" : "rightFoot",
    )!;
    const sole: readonly IAutoMovieVector3[] = HumanFoot.sole(
      performer.body,
      side,
      { ankle: ankle.worldPosition, rotation: ankle.worldRotation },
    );
    const lowest: number = Math.min(
      ...sole.map((point: IAutoMovieVector3): number => point.y),
    );
    if (Math.abs(lowest - performer.at.y) > PAD_LIMIT)
      throw refusal("support", "both carriers need settled feet at closure");
  }
  const grip: IAutoMovieRigidTransform = HumanPropFrame.relative(prop.frame, {
    position: HumanHand.frame(performer.body, bones, hand, "grip").point,
    rotation: bones.get(hand === "left" ? "leftHand" : "rightHand")!
      .worldRotation,
  });
  return {
    role,
    film,
    anchor: id + "/" + performer.subject,
    closed,
    arrived: closed,
    grip,
  };
}

/*
 * Replan an actor's private take with the shared carry's walk: hold the grip
 * until the lift ends, then walk the carton's trajectory carried rigidly from the
 * actor's own grip stance, turning with the carton, and stand.
 */
function travel(
  seed: string,
  prop: IAutoMovieMotionHumanProp,
  acquired: IAcquisition,
  trajectory: IAutoMovieMotionHumanSharedCarry.IStageTrajectory,
  turn: number,
  start: number,
): IAcquisition {
  const subject: string = acquired.role.performer.subject;
  const stance: IAutoMovieMotionHumanPosture = acquired.film.posture(
    subject,
    acquired.closed,
  );
  const floor: number = acquired.role.performer.at.y;
  const offset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    stance.root,
    prop.frame.position,
  );
  const waypoints: readonly IAutoMovieVector3[] = trajectory.via ?? [];
  function carried(point: IAutoMovieVector3, yaw: number): IAutoMovieVector3 {
    const moved: IAutoMovieVector3 = turned(offset, yaw);
    return { x: point.x + moved.x, y: floor, z: point.z + moved.z };
  }
  const film: AutoMovieMotionHumanPerformance = take(
    seed,
    prop,
    acquired.role,
    (chain: AutoMovieMotionHumanChain): AutoMovieMotionHumanChain =>
      chain
        .stand({ hold: start - acquired.closed, sway: 0 })
        .walk(
          {
            to: carried(trajectory.to.position, turn),
            via: waypoints.map(
              (point: IAutoMovieVector3, k: number): IAutoMovieVector3 =>
                carried(point, (turn * (k + 1)) / (waypoints.length + 1)),
            ),
            face: stance.yaw + (turn * 180) / Math.PI,
            ...(trajectory.pace === undefined ? {} : { pace: trajectory.pace }),
          },
          "travel",
        )
        .stand({ hold: AFTER, sway: 0 }),
  );
  return {
    ...acquired,
    film,
    arrived: film.instant({ of: "travel", event: "end" }),
  };
}

// One actor's private take: an optional wait, the pickup and what follows.
function take(
  seed: string,
  prop: IAutoMovieMotionHumanProp,
  role: IAutoMovieMotionHumanSharedCarry.IStageRole,
  after: (chain: AutoMovieMotionHumanChain) => AutoMovieMotionHumanChain,
): AutoMovieMotionHumanPerformance {
  let action: AutoMovieMotionHumanChain = AutoMovieMotionHumanChain.subject(
    role.performer.subject,
  );
  if ((role.wait ?? 0) > 0) action = action.stand({ hold: role.wait! });
  return new AutoMovieMotionHumanPerformance({
    seed,
    performers: [role.performer],
    props: [{ ...prop, motion: (): IAutoMovieRigidTransform => prop.frame }],
    composition: after(
      action.pickUp(
        { prop: prop.subject, handle: role.handle, hand: role.hand, lift: 0 },
        "acquire",
      ),
    ).node,
  });
}

// The capsule collider a round handle's aperture and centre name.
function materialRail(
  prop: IAutoMovieMotionHumanProp,
  handle: string,
): Capsule | undefined {
  const point: IAutoMovieVector3 | undefined = prop.points[handle]?.point;
  const contact: IAutoMovieAffordance | undefined = prop.affordances?.find(
    (item: IAutoMovieAffordance): boolean => item.id === handle,
  );
  if (
    point === undefined ||
    contact?.kind !== "handle" ||
    contact.symmetry !== "round"
  )
    return undefined;
  return prop.shapes?.find(
    (shape: IAutoMoviePhysicalShape): shape is Capsule =>
      shape.kind === "capsule" &&
      Math.abs((contact.aperture ?? 0) - shape.radius * 2) < EPSILON &&
      AutoMovieEngineVector3.distance(point, shape.transform.position) <
        EPSILON,
  );
}

// The planner reports an infeasible trajectory as a range error.
function prepareTrajectory(
  input: IAutoMovieMotionHumanSharedCarry.IInput,
): IAutoMovieMotionHumanSharedCarry.IPrepared {
  try {
    return motionHumanSharedCarry(input);
  } catch (error: unknown) {
    if (error instanceof RangeError) throw refusal("trajectory", error.message);
    throw error;
  }
}

// The displayed joints of a private take, with its limb goals already solved.
function displayed(
  film: AutoMovieMotionHumanPerformance,
  subject: string,
  seconds: number,
): IAutoMovieMotionHumanPosture {
  const raw: IAutoMovieMotionHumanPosture = film.posture(subject, seconds);
  return {
    ...raw,
    limbs: {},
    joints: ExerciseKey.shown(film.pose(subject, seconds)).joints,
  };
}

// The carried arm rides the actor's own walking body from its private take.
function carrier(
  actor: IAcquisition,
): IAutoMovieMotionHumanSharedCarry.ICarrier {
  return {
    performer: actor.role.performer,
    side: actor.role.hand,
    site: actor.role.handle,
    rotation: actor.grip.rotation,
    posture: (seconds: number): IAutoMovieMotionHumanPosture =>
      displayed(actor.film, actor.role.performer.subject, seconds),
  };
}

function placed(
  actor: IAcquisition,
  settled: number,
): IAutoMovieMotionHumanSharedCarry.IPreparedRole {
  return {
    subject: actor.role.performer.subject,
    hand: actor.role.hand,
    handle: actor.role.handle,
    anchor: actor.anchor,
    from: actor.closed,
    to: settled + (actor.role.releaseAfter ?? 0.08),
  };
}

/*
 * One role's plan on the shared film clock: its private approach until its
 * grip closes, a still hold until the later actor closes, the shared lift,
 * carried walk and lowering, the placed hold until its own release and a
 * relaxing withdrawal. The feet keep the private take's plants throughout,
 * stepping with the walk. Displayed pads and the registered carton frame are
 * checked over the whole grip.
 */
function rolePlan(
  context: IAutoMovieMotionHumanActionContext,
  actor: IAcquisition,
  role: IAutoMovieMotionHumanSharedCarry.IPreparedRole,
  episode: IAutoMovieMotionHumanSharedCarry.IPreparedEpisode,
  lift: number,
  carried: IAutoMovieMotionHumanSharedCarry.ICarrier["posture"],
): IAutoMovieMotionHumanActionPlan {
  if (
    Math.abs(context.start) > EPSILON ||
    context.body !== actor.role.performer.body
  )
    throw refusal(
      "clock",
      "start each staged chain at film zero with its prepared body",
    );
  const duration: number = role.to + WITHDRAW;
  const prop: IAutoMovieMotionHumanPropReader = context.prop(episode.prop);
  const rail: Capsule | undefined = materialRail(prop.prop, role.handle);
  if (rail === undefined)
    throw refusal("handle", "use the named material rail in the placed scene");
  const placedPose: IAutoMovieMotionHumanPosture = carried(episode.settled);
  const joints: IAutoMovieMotionHumanPosture["joints"] = {
    ...placedPose.joints,
  };
  for (const [bone, angles] of Object.entries(
    ExerciseKey.standing(context.body).joints,
  )) {
    if (
      bone.startsWith(role.hand) &&
      /^(Shoulder|UpperArm|LowerArm|Hand|Thumb|Index|Middle|Ring|Little)/.test(
        bone.slice(role.hand.length),
      )
    )
      joints[bone as AutoMovieHumanoidBone] = angles;
  }
  const loose: IAutoMovieMotionHumanPosture = { ...placedPose, joints };
  const feet: IAutoMovieMotionHumanContactWindow[] = [];
  for (const segment of actor.film.segments(role.subject))
    for (const contact of segment.plan.contacts) {
      if (contact.kind !== "plant") continue;
      const from: number = Math.max(
        segment.entryTime,
        segment.start + contact.from * segment.plan.duration,
      );
      const to: number = Math.min(
        duration,
        segment.end,
        segment.start + contact.to * segment.plan.duration,
      );
      if (from < to)
        feet.push({ ...contact, from: from / duration, to: to / duration });
    }
  function check(bones: Parameters<VerifyDisplayed>[0], seconds: number): void {
    const actual: IAutoMovieRigidTransform = prop.frame(seconds);
    const expected: IAutoMovieRigidTransform = episode.frame(seconds);
    if (
      AutoMovieEngineVector3.distance(actual.position, expected.position) >
        EPSILON ||
      AutoMovieEngineQuaternion.angle(actual.rotation, expected.rotation) >
        0.001
    ) {
      throw refusal(
        "prop",
        "register the staged frame for the whole played grip interval",
      );
    }
    requirePads(actor.role, rail!, actual, bones(seconds));
  }
  return {
    duration,
    contacts: [
      ...feet,
      {
        part: role.hand === "left" ? "leftHand" : "rightHand",
        kind: "grip",
        from: role.from / duration,
        to: role.to / duration,
        support: { kind: "prop", subject: episode.prop, point: role.handle },
      },
    ],
    events: [
      { name: "gripClosed", share: role.from / duration },
      { name: "lift", share: lift / duration },
      { name: "arrived", share: actor.arrived / duration },
      { name: "settled", share: episode.settled / duration },
      { name: "release", share: role.to / duration },
      { name: "relax", share: 1 },
    ],
    posture: (seconds: number): IAutoMovieMotionHumanPosture => {
      if (seconds < lift) return displayed(actor.film, role.subject, seconds);
      if (seconds <= episode.settled) return carried(seconds);
      if (seconds <= role.to) return placedPose;
      return mixHumanPosture(
        placedPose,
        loose,
        AutoMovieEngineMotionSampling.minimumJerkShare(
          Math.min(1, (seconds - role.to) / WITHDRAW),
        ),
      );
    },
    verifyDisplayed: (
      bones: Parameters<VerifyDisplayed>[0],
      span: Parameters<VerifyDisplayed>[1],
    ): void => {
      if (
        span !== undefined &&
        (span.entryTime > role.from + EPSILON || span.end < role.to - EPSILON)
      )
        throw refusal(
          "clock",
          "keep both staged grip and release cues in their realized spans",
        );
      check(bones, role.from);
      check(bones, role.to);
      const spanSeconds: number = episode.settled - lift;
      const samples: number = Math.ceil(spanSeconds * 24);
      for (let i: number = 0; i <= samples; ++i)
        check(bones, lift + (spanSeconds * i) / samples);
    },
  };
}

function staticSupport(
  contact: IAutoMovieMotionHumanSharedCarry.IStageSupport,
): IAutoMovieMotionHumanPropReader {
  return {
    prop: contact.prop,
    frame: (): IAutoMovieRigidTransform => contact.prop.frame,
  };
}

// All four bottom corners of the carton's box must rest on the named face.
function fit(
  box: Box,
  frame: IAutoMovieRigidTransform,
  support: IAutoMovieMotionHumanPropReader,
  point: string,
  seconds: number,
): void {
  const face: HumanMaterialContact.IFace | undefined =
    support.prop.fixed === true
      ? HumanMaterialContact.prepare(support, point, seconds)?.at(seconds)
      : undefined;
  if (face === undefined)
    throw refusal("support", "name a fixed receiver with a material face");
  const posed: IAutoMovieRigidTransform = HumanPropFrame.compose(
    frame,
    box.transform,
  );
  for (const x of [-box.halfExtents.x, box.halfExtents.x])
    for (const z of [-box.halfExtents.z, box.halfExtents.z]) {
      const corner: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        posed.position,
        AutoMovieEngineQuaternion.rotateVector(posed.rotation, {
          x,
          y: -box.halfExtents.y,
          z,
        }),
      );
      const result: ReturnType<typeof HumanMaterialContact.point> =
        HumanMaterialContact.point(face, corner);
      if (result === undefined || Math.abs(result.clearance) > PAD_LIMIT)
        throw refusal(
          "support",
          "land all four bottom corners on the receiving face",
        );
    }
}

// The displayed index and middle pads must touch the handle's capsule.
function requirePads(
  role: IAutoMovieMotionHumanSharedCarry.IStageRole,
  rail: Capsule,
  frame: IAutoMovieRigidTransform,
  bones: Bones,
): void {
  const posed: IAutoMovieRigidTransform = HumanPropFrame.compose(
    frame,
    rail.transform,
  );
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    posed.rotation,
  );
  for (const pad of ["indexPad", "middlePad"] as const) {
    const point: IAutoMovieVector3 = HumanHand.frame(
      role.performer.body,
      bones,
      role.hand,
      pad,
    ).point;
    const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      inverse,
      AutoMovieEngineVector3.subtract(point, posed.position),
    );
    const gap: number =
      Math.hypot(
        local.x,
        local.z,
        Math.max(0, Math.abs(local.y) - rail.halfLength),
      ) - rail.radius;
    if (Math.abs(gap) > PAD_LIMIT)
      throw refusal(
        "grip",
        "keep both displayed finger pads on " + role.handle,
      );
  }
}

function refusal(axis: string, reason: string): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "reach",
    axis,
    value: null,
    reason,
    fix: "adjust the authored participants, material contact or trajectory",
  });
}
