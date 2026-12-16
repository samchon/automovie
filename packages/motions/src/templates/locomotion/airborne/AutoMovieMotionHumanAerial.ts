import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreGravity,
  AutoMovieCoreKinematics,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlatformDive,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanSalto,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionCompiler } from "../../../primitives/compiler/AutoMovieMotionCompiler";
import { AutoMovieMotionHumanAuthoring } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanFlight } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight";
import { AutoMovieMotionHumanFrame } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPhases } from "../../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { aerialCanopyDescent } from "../../../internal/aerial/aerialCanopyDescent";
import { aerialPlatformDive } from "../../../internal/aerial/aerialPlatformDive";
import { FLIGHT_ROTATION_SIDEWAYS } from "../../../internal/airborne-motion/FLIGHT_ROTATION_SIDEWAYS";
import { FLIGHT_ROTATION_SOMERSAULT } from "../../../internal/airborne-motion/FLIGHT_ROTATION_SOMERSAULT";
import { FLIGHT_ROTATION_TWIST } from "../../../internal/airborne-motion/FLIGHT_ROTATION_TWIST";
import { humanPostureHeading } from "../../../internal/body-kinematics/humanPostureHeading";
import { prepareAssembleHumanPosture } from "../../../internal/body-kinematics/prepareAssembleHumanPosture";
import { preparePoseBones } from "../../../internal/body-kinematics/preparePoseBones";
import { prepareBuiltinMotion } from "../../../internal/motion-compiler/prepareBuiltinMotion";
import { withContactWarnings } from "../../../internal/partner-contact/withContactWarnings";
import { prepareHumanBeneathObservation } from "../../../internal/reference-frames/prepareHumanBeneathObservation";

/** Airborne action templates that use the performer's current exit frame. */
export namespace AutoMovieMotionHumanAerial {
  /** The named posture keys used during a canopy descent. */
  export type CanopyInstant = "start" | "deploy" | "full" | "end";

  /** A free-fall and canopy descent from an airborne entry. */
  export interface ICanopyDescent
    extends IAutoMovieMotionHumanFlight.IMeasureFall {
    /** The height trigger, inflation time and inflated drag area. */
    canopy: IAutoMovieMotionHumanFlight.ICanopy;

    /** Optional joint and attitude keys from exit to touchdown. */
    keys?: IAutoMovieMotionHumanFlight.IFall<CanopyInstant>["keys"];
  }

  /** A two-foot jump from standing, straight up or to a spot. */
  export interface IJump {
    /**
     * The root's rise above its take-off height, metres; positive.
     * @exclusiveMinimum 0
     */
    apex: number;

    /**
     * The spot on the landing surface the jump comes down on, read at the
     * start. The root lands over it as it stood over the floor beneath it,
     * and as high above it. Straight up when absent.
     */
    to?: IAutoMovieMotionFrameTarget;

    /**
     * Seconds of the crouch and push before the feet leave; positive.
     * @exclusiveMinimum 0
     */
    push: number;

    /**
     * Knee flexion at the deepest of the crouch, degrees in [0, 130]; 70 when absent.
     * @minimum 0
     * @maximum 130
     */
    depth?: number;

    /** Whether the arms swing up with the push; they do when absent. */
    arms?: boolean;
  }

  /**
   * A somersaulting or twisting jump from standing, in place or to a spot
   * (`IAutoMovieMotionHumanSalto.IParams`).
   */
  export type ISalto = IAutoMovieMotionHumanSalto.IParams;

  /** A landing from an airborne entry. */
  export interface ILand {
    /** A fixed fixture and optional site under the landing feet. */
    on?: IAutoMovieMotionHumanFlight.ILand["on"];

    /** The feet that touch; both together when absent. */
    feet?: "both" | AutoMovieHumanSide;

    /**
     * Seconds from touchdown until standing again; positive.
     * @exclusiveMinimum 0
     */
    recover: number;

    /**
     * Knee flexion at the deepest, degrees in [0, 130]; by the speed when absent.
     * @minimum 0
     * @maximum 130
     */
    depth?: number;
  }

  /**
   * Stage free-fall, canopy inflation and descent to the touchdown instant.
   *
   * Begin airborne at the exit. Opening, full inflation and touchdown keep
   * the Flight command's measured clock. The approach has no support plants.
   * Touchdown is the decisive cue. The following action supplies any ground
   * contact or landing recovery.
   *
   * @param context The airborne performer, canopy and optional posture keys.
   * @returns The descent or the admitted free-fall interval and findings.
   * @see AutoMovieMotionHumanFlight.prepareFall
   * @mechanics delegated
   */
  export function canopyDescent(
    context: IAutoMovieMotionHumanActionContext<ICanopyDescent>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return aerialCanopyDescent(context);
  }

  /**
   * Crouch, push off both feet and fly straight up or to a spot, ending in the
   * air.
   *
   * The crouch and push take `push` seconds, scaled by the manner's tempo.
   * The feet leave at the decisive `takeoff`, the `flight` instant, with the
   * vertical speed `sqrt(2 g apex)`. Straight up, the root rides the
   * ballistic arc back to its take-off height in `sqrt(8 apex / g)` seconds,
   * which gravity fixes. With `to`, the flight carries the floor beneath the
   * entry root to that spot: the root travels the same distance at its own
   * height, and lands higher or lower by the spot's height above the floor,
   * gravity fixing the seconds from the apex and that rise. The action ends
   * airborne at that instant, also named `touchdown`. Play {@link land} next
   * to absorb the landing.
   *
   * @param context The standing performer, the apex, the push and the spot.
   * @returns The prepared jump ending airborne, or the timing, apex or
   *   support findings with any usable motion.
   * @mechanics delegated
   */
  export function jump(
    context: IAutoMovieMotionHumanActionContext<IJump>,
  ): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
    const solved: IAutoMovieResult<
      IAutoMovieMotionHumanFlight.ISolved,
      IAutoMovieMotionError,
      null
    > = solve(context);
    if (!solved.success) return solved;
    const clock: IAutoMovieResult<
      IAutoMovieMotionHumanPhases<Instant>,
      IAutoMovieMotionError,
      null
    > = sequence(
      context,
      solved.value.duration,
    );
    if (!clock.success) return withContactWarnings(clock, solved);
    const phases: IAutoMovieMotionHumanPhases<Instant> = clock.value;
    const propelled: IAutoMovieResult<
      IAutoMovieVector3,
      IAutoMovieMotionError,
      null
    > = AutoMovieMotionHumanFlight.velocityFromPush(
        solved.value,
        phases.time("flight"),
      );
    if (!propelled.success) return withContactWarnings(propelled, solved, clock);
    const launched: IAutoMovieResult<
      IAutoMovieMotionHumanFlight.IPreparedTakeoff,
      IAutoMovieMotionError,
      null
    > = push(
      context,
      phases,
      propelled.value,
    );
    if (!launched.success) return withContactWarnings(launched, solved, clock, propelled);
    const moved: IAutoMovieResult<
      IAutoMovieMotionHumanPreparedPart,
      IAutoMovieMotionError,
      IAutoMovieMotionHumanPreparedPart | null
    > = AutoMovieMotionHumanFlight.arc(
      AutoMovieMotionHumanAuthoring.over(context, [launched.value.part]),
      { phases, start: "flight", end: "end", velocity: propelled.value },
    );
    return withContactWarnings(
      launched.value.compose({
        phases,
        parts: [moved],
        decisive: "takeoff",
      }),
      solved,
      clock,
      propelled,
    );
  }

  /**
   * Crouch, push off both feet and somersault or twist, in place or to a spot,
   * ending in the air.
   *
   * The push and the take-off velocity are {@link jump}'s: the vertical speed
   * `sqrt(2 g apex)` and, with `to`, the level speed that carries the floor
   * beneath the entry root to that spot. The flight's seconds come from
   * `AutoMovieMotionHumanFlight.prepareRotate` for that velocity, read from
   * the push's displayed release and landing on `to` (or the take-off
   * level), and the same trajectory
   * turns the body through `somersaults` and `twists`, closing into `shape`
   * and opening for the landing (`closed`, `apex`, `opened`). The action ends
   * airborne, also named `touchdown`; play {@link land} next. A standing back
   * tuck is `somersaults: -1, shape: "tuck"`; a side salto is `axis:
   * "sagittal"`; a tour en l'air is `somersaults: 0, twists: 2`.
   *
   * @param context The standing performer, the turns, shape, apex, push and
   *   spot.
   * @returns The prepared salto, decisive as the feet leave, or its findings
   *   with any usable take-off or flight.
   * @mechanics delegated
   */
  export function salto(
    context: IAutoMovieMotionHumanActionContext<ISalto>,
  ): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
    const p: ISalto = context.params;
    const solved: IAutoMovieResult<
      IAutoMovieMotionHumanFlight.ISolved,
      IAutoMovieMotionError,
      null
    > = solve(context);
    if (!solved.success) return solved;
    const initial: IAutoMovieResult<
      IAutoMovieMotionHumanPhases<Instant>,
      IAutoMovieMotionError,
      null
    > = sequence(
      context,
      solved.value.duration,
    );
    if (!initial.success) return withContactWarnings(initial, solved);
    const phases: IAutoMovieMotionHumanPhases<Instant> = initial.value;
    const release: number = phases.time("flight");
    const propelled: IAutoMovieResult<
      IAutoMovieVector3,
      IAutoMovieMotionError,
      null
    > = AutoMovieMotionHumanFlight.velocityFromPush(solved.value, release);
    if (!propelled.success) return withContactWarnings(propelled, solved, initial);
    let velocity: IAutoMovieVector3 = propelled.value;
    let launched: IAutoMovieResult<
      IAutoMovieMotionHumanFlight.IPreparedTakeoff,
      IAutoMovieMotionError,
      null
    > = push(context, phases, velocity);
    if (!launched.success) return withContactWarnings(launched, solved, initial, propelled);
    // A shaped horizontal salto reopens into the standing leg pose, changing
    // both the touchdown drop and the terminal COM-to-root offset relative to
    // the push-off pose. Re-solve the take-off horizontal velocity in closed
    // form for that exact touchdown geometry before running the angular flight
    // solver once.
    if (
      p.to !== undefined &&
      p.shape !== "straight" &&
      Math.hypot(velocity.x, velocity.z) > 1e-6
    ) {
      const targetAt = AutoMovieMotionHumanFrame.prepareAt(context, { target: p.to })(
        release,
      );
      if (targetAt.success) {
        const target: IAutoMovieVector3 = targetAt.value.position;
        const body = context.body;
        const assemble = prepareAssembleHumanPosture(body);
        const bonesAt = preparePoseBones(body);
        const comAt = AutoMovieCoreKinematics.prepareResolveAutoMovieCenterOfMassPlace(
          body.massModel,
        );
        const legBones: ReadonlySet<string> = new Set([
          "leftUpperLeg",
          "leftLowerLeg",
          "leftFoot",
          "rightUpperLeg",
          "rightLowerLeg",
          "rightFoot",
        ]);
        const entryLegs: IAutoMovieMotionHumanPosture["joints"] = {};
        for (const joint of context.entry.pose.joints) {
          if (legBones.has(joint.bone)) {
            entryLegs[joint.bone] = [
              joint.flexion ?? 0,
              joint.abduction ?? 0,
              joint.twist ?? 0,
            ];
          }
        }
        const g: number = AutoMovieCoreGravity.STANDARD;
        const vy: number = solved.value.velocity.y;
        const frame: IAutoMovieQuaternion | undefined =
          p.axis === "sagittal" ? FLIGHT_ROTATION_SIDEWAYS : undefined;
        const spinTurn: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
          FLIGHT_ROTATION_SOMERSAULT(360 * p.somersaults),
          FLIGHT_ROTATION_TWIST(360 * (p.twists ?? 0)),
        );
        const relativeTurn: IAutoMovieQuaternion =
          frame === undefined
            ? spinTurn
            : AutoMovieCoreQuaternion.multiply(
                AutoMovieCoreQuaternion.multiply(frame, spinTurn),
                AutoMovieCoreQuaternion.inverse(frame),
              );
        for (let pass: number = 0; pass < 3; ++pass) {
          const lifted = prepareHumanBeneathObservation(
            AutoMovieMotionHumanAuthoring.over(context, [launched.value.part]),
          )(release);
          if (!lifted.success) break;
          const entry: IAutoMovieMotionHumanPosture = lifted.value;
          const flat: IAutoMovieMotionHumanPosture = {
            ...entry,
            root: { x: 0, y: 0, z: 0 },
            yaw: 0,
            pitch: 0,
            roll: 0,
          };
          const first: IAutoMovieResolvedBones = bonesAt(assemble(flat).pose);
          const firstCentre: IAutoMovieVector3 = comAt(first);
          const last: IAutoMovieResolvedBones = bonesAt(
            assemble({ ...flat, joints: { ...entry.joints, ...entryLegs } }).pose,
          );
          const lastCentre: IAutoMovieVector3 = comAt(last);
          const q0: IAutoMovieQuaternion = humanPostureHeading(entry);
          const orientation: IAutoMovieQuaternion =
            AutoMovieCoreQuaternion.multiply(q0, relativeTurn);
          const origin: IAutoMovieVector3 = AutoMovieCoreVector3.add(
            entry.root,
            AutoMovieCoreQuaternion.rotateVector(q0, firstCentre),
          );
          const lower: number = Math.min(
            ...(["ballLeft", "heelLeft", "ballRight", "heelRight"] as const).map(
              (name): number => {
                const socket: IAutoMovieHumanoidSurfaces.IFrame =
                  body.surfaces.sockets[name];
                const point: IAutoMovieVector3 =
                  AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
                    socket,
                  )(last[AutoMovieCoreBoneIndex[socket.bone]]!);
                return AutoMovieCoreQuaternion.rotateVector(
                  orientation,
                  AutoMovieCoreVector3.subtract(point, lastCentre),
                ).y;
              },
            ),
          );
          const drop: number = origin.y - target.y + lower;
          const discriminant: number = vy * vy + 2 * g * drop;
          if (discriminant < 0) break;
          const landingDuration: number = (vy + Math.sqrt(discriminant)) / g;
          if (landingDuration <= 0) break;
          const terminalCentre: IAutoMovieVector3 =
            AutoMovieCoreQuaternion.rotateVector(orientation, lastCentre);
          const vx: number =
            (target.x + terminalCentre.x - origin.x) / landingDuration;
          const vz: number =
            (target.z + terminalCentre.z - origin.z) / landingDuration;
          if (Math.hypot(vx - velocity.x, vz - velocity.z) <= 1e-4) break;
          const nextVelocity: IAutoMovieVector3 = { x: vx, y: vy, z: vz };
          const relaunched: IAutoMovieResult<
            IAutoMovieMotionHumanFlight.IPreparedTakeoff,
            IAutoMovieMotionError,
            null
          > = push(
            context,
            phases,
            nextVelocity,
          );
          if (!relaunched.success) break;
          velocity = nextVelocity;
          launched = relaunched;
        }
      }
    }
    const rotation: IAutoMovieResult<
      IAutoMovieMotionHumanFlight.IPreparedRotate,
      IAutoMovieMotionError,
      IAutoMovieMotionHumanPreparedPart | null
    > = AutoMovieMotionHumanFlight.prepareRotate(
        AutoMovieMotionHumanAuthoring.over(context, [launched.value.part]),
        {
          release,
          somersaults: p.somersaults,
          ...(p.twists === undefined ? {} : { twists: p.twists }),
          ...(p.axis === undefined ? {} : { axis: p.axis }),
          shape: p.shape,
          velocity,
          ...(p.to === undefined ? {} : { land: p.to }),
        },
      );
    if (!rotation.success)
      return withContactWarnings(launched.value.compose({
        phases, parts: [rotation],
      }), solved, initial, propelled);
    const clock: IAutoMovieResult<
      IAutoMovieMotionHumanPhases<Instant>,
      IAutoMovieMotionError,
      null
    > = sequence(
      context,
      rotation.value.measure.duration,
    );
    return withContactWarnings(
      launched.value.compose({
        phases: clock.success ? clock.value : phases,
        parts: [
          { ...rotation, value: rotation.value.part },
          ...(clock.success ? [] : [clock]),
        ],
        decisive: "takeoff",
      }),
      solved,
      initial,
      propelled,
    );
  }

  /**
   * Push off a platform and dive hands first into the water, braking to a
   * stop under the surface (`IAutoMovieMotionHumanPlatformDive`).
   *
   * The push is {@link jump}'s, toward the spot `to` over the water through
   * `apex`. `AutoMovieMotionHumanFlight.prepareDive` measures the leading
   * wrist's crossing from the displayed release; the body closes into the
   * entry `shape` on the ballistic hip path by `lined`, `lineup` seconds
   * before the crossing, holds it through `waterEntry` and stops `stop`
   * seconds later with the wrists, head, hips and ankles under the surface.
   * A platform dive's forward somersault is the half turn the line-up makes
   * from the upright release to the head-down shape.
   *
   * @param context The diver standing on the platform prop, and the dive.
   * @returns The dive or the admitted push and flight with findings.
   * @mechanics delegated
   */
  export function dive(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPlatformDive.IParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return aerialPlatformDive(context);
  }

  /**
   * Absorb a landing from the air and rise to stand.
   *
   * Enter airborne, as {@link jump} and {@link salto} end, with the soles, or
   * the balls with the heels raised, at the floor or named fixture. The feet touch at the
   * decisive `touchdown`, any raised heel lowers onto the floor, the knees take the
   * incoming speed and the body rises to stand by `stood`, `recover` seconds
   * later (scaled by the manner's tempo). The feet stay planted.
   *
   * @param context The airborne performer, the landing feet and recovery.
   * @returns The prepared landing ending standing, or findings about its
   *   incoming velocity, touchdown support or recovery.
   * @mechanics delegated
   */
  export function land(
    context: IAutoMovieMotionHumanActionContext<ILand>,
  ): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
    const clock: IAutoMovieResult<
      IAutoMovieMotionHumanPhases<"start" | "absorb" | "end">,
      IAutoMovieMotionError,
      null
    > = AutoMovieMotionHumanPhases.sequenceResult<"absorb">(context, {
        phases: [
          { name: "absorb", length: context.params.recover, event: false },
        ],
      });
    if (!clock.success) return clock;
    return prepareLanding(context, {
      clocks: [clock.value],
      operands: [{
        type: "flightLand",
        props: {
          time: "start",
          end: "end",
          feet: context.params.feet ?? "both",
          ...(context.params.on === undefined ? {} : { on: context.params.on }),
          ...(context.params.depth === undefined
            ? {}
            : { depth: context.params.depth }),
        },
        timing: clock,
      }],
    });
  }

  /** Stand from the fitted touchdown over the absorbing clock. */
  const prepareLanding: ReturnType<typeof AutoMovieMotionCompiler.human<string>> =
    prepareBuiltinMotion<string>((): ReturnType<typeof AutoMovieMotionCompiler.human<string>> =>
      AutoMovieMotionCompiler.human<string>({
        type: "human",
        timing: { type: "prepared", index: 0 },
        base: { type: "input", operation: "flightLand", index: 0 },
        parts: [],
        policy: { decisive: "touchdown" },
      }),
    );

  /** The clock of a jump: the push, then the flight to the take-off height. */
  type Instant = "start" | "push" | "flight" | "end" | "touchdown";

  /**
   * The take-off velocity and flight time for the apex: straight up, or from
   * the floor beneath the entry root to the landing spot, which the root
   * follows at its own height.
   */
  function solve(
    context: IAutoMovieMotionHumanActionContext<IJump>,
  ): IAutoMovieResult<IAutoMovieMotionHumanFlight.ISolved, IAutoMovieMotionError, null> {
    const to: IAutoMovieMotionFrameTarget | undefined = context.params.to;
    return AutoMovieMotionHumanFlight.solve(context, {
      ...(to === undefined
        ? { start: { type: "root" }, end: { type: "root" } }
        : {
            start: "support",
            end: to,
          }),
      apex: context.params.apex,
    });
  }

  /** The push of `push` seconds, then the fixed flight. */
  function sequence(
    context: IAutoMovieMotionHumanActionContext<IJump>,
    flight: number,
  ): IAutoMovieResult<IAutoMovieMotionHumanPhases<Instant>, IAutoMovieMotionError, null> {
    return AutoMovieMotionHumanPhases.sequenceResult<"push" | "flight", "touchdown">(
      context,
      {
        phases: [
          { name: "push", length: context.params.push, event: false },
          { name: "flight", length: flight, fixed: true },
        ],
        names: { end: "touchdown" },
      },
    );
  }

  /** The two-foot crouch and push that leaves at `flight` with `velocity`. */
  function push(
    context: IAutoMovieMotionHumanActionContext<IJump>,
    phases: IAutoMovieMotionHumanPhases<Instant>,
    velocity: IAutoMovieMotionHumanFlight.ISolved["velocity"],
  ): IAutoMovieResult<
    IAutoMovieMotionHumanFlight.IPreparedTakeoff,
    IAutoMovieMotionError,
    null
  > {
    return AutoMovieMotionHumanFlight.prepareTakeoff(context, {
      phases,
      start: "start",
      time: "flight",
      feet: "both",
      velocity,
      ...(context.params.depth === undefined ? {} : { depth: context.params.depth }),
      ...(context.params.arms === undefined ? {} : { arms: context.params.arms }),
    });
  }
}
