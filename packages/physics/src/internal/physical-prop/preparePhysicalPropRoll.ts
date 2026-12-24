import {
  AutoMovieGeometryFilmToleranceOperations,
  AutoMovieGeometryGravity,
  AutoMovieGeometryKinematicsOperations,
  AutoMovieGeometryRotationOperations,
  AutoMovieGeometryQuaternion as Quaternion,
  AutoMovieGeometryVector3 as Vector,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionTrajectory,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieTrajectoryIntegrationError,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMoviePhysicsProp } from "../../physics/dynamics/AutoMoviePhysicsProp";
import type { IKernelRefusal } from "../motion-validation/IKernelRefusal";
import { refuseKernel } from "../motion-validation/refuseKernel";
import type { IPhysicalPropRollRead } from "./IPhysicalPropRollRead";
import { holdPhysicalProp } from "./holdPhysicalProp";
import { physicalPropRollStop } from "./physicalPropRollStop";
import { preparePhysicalPropRollPhase } from "./preparePhysicalPropRollPhase";

const FILM_REFINEMENT = AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT;
const FILM_REFINEMENT_ANGLE = AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT_ANGLE;
const STANDARD_GRAVITY = AutoMovieGeometryGravity.STANDARD;
const shortestArcBetween = AutoMovieGeometryRotationOperations.shortestArcBetween;
const ZERO = AutoMovieGeometryKinematicsOperations.ZERO;

/** Prepare the contact impulse, rolling resistance and the prop's film clock. */
export function preparePhysicalPropRoll(
  props: AutoMoviePhysicsProp.IRoll,
):
  | IAutoMovieResult.ISuccess<AutoMoviePhysicsProp.IRollPlan, never>
  | IAutoMovieResult.IFailure<AutoMoviePhysicsProp.IRollPlan, IAutoMovieTrajectoryIntegrationError>
  | IKernelRefusal<AutoMoviePhysicsProp.RefusalKind> {
  const { radius, gyration, surface, start, end } = props;
  if (radius <= 0)
    return refuseKernel("size", "radius", radius, "give a positive radius");
  if (gyration <= 0)
    return refuseKernel("size", "gyration", gyration, "give a positive gyration");
  if (end <= start)
    return refuseKernel("interval", "end", end, "give an end second after the start");
  if (surface.friction < 0)
    return refuseKernel("surface", "surface.friction", surface.friction, "give a nonnegative friction");
  if (surface.resistance < 0)
    return refuseKernel("surface", "surface.resistance", surface.resistance, "give a nonnegative rolling resistance");
  const normal: IAutoMovieVector3 = Vector.normalize(surface.normal);
  if (normal.y <= 0)
    return refuseKernel("surface", "surface.normal", normal.y, "use a plane with upward support");
  const support: number = STANDARD_GRAVITY * normal.y;
  const gap: number = Vector.dot(Vector.subtract(props.from.position, surface.point), normal) -
    radius;
  const tolerance: number = FILM_REFINEMENT;
  if (Math.abs(gap) > tolerance)
    return refuseKernel("apart", "from", gap, "place the centre one radius above the plane", {
      minimum: -tolerance,
      maximum: tolerance,
      unit: "m",
    });
  const horizon: number = end - start;
  const normalSpeed: number = Vector.dot(props.velocity, normal);
  if (Math.abs(normalSpeed) > tolerance / horizon)
    return refuseKernel("leaving", "velocity", normalSpeed, "use a velocity along the plane", {
      minimum: -tolerance / horizon,
      maximum: tolerance / horizon,
      unit: "m/s",
    });
  let velocity: IAutoMovieVector3 = Vector.addScaled(
    props.velocity,
    normal,
    -normalSpeed,
  );
  let rotation: IAutoMovieQuaternion = { ...props.from.rotation };
  let lateralPull: number = 0;
  let pull: IAutoMovieVector3 = {
    x: support * normal.x,
    y: -STANDARD_GRAVITY * (normal.x ** 2 + normal.z ** 2),
    z: support * normal.z,
  };
  let spin: IAutoMovieVector3 = props.spin
    ? { ...props.spin }
    : Vector.scale(Vector.cross(normal, velocity), 1 / radius);
  if (props.axis !== undefined) {
    const axle: IAutoMovieVector3 = Quaternion.rotateVector(
      props.from.rotation,
      Vector.normalize(props.axis),
    );
    const elevation: number = Math.asin(Math.min(1, Math.abs(Vector.dot(axle, normal)))) /
      Quaternion.DEG2RAD;
    if (Vector.length(axle) === 0 || elevation > FILM_REFINEMENT_ANGLE)
      return refuseKernel("tilt", "axis", elevation, "use a nonzero axle in the support plane");
    const forward: IAutoMovieVector3 = Vector.normalize(
      Vector.cross(axle, normal),
    );
    const axialSpeed: number = Vector.length(Vector.cross(velocity, forward));
    if (axialSpeed > tolerance / horizon)
      return refuseKernel("leaving", "velocity", axialSpeed, "give the wheel a velocity perpendicular to its axle");
    const axis: IAutoMovieVector3 = Vector.cross(normal, forward);
    if (props.spin !== undefined) {
      const offAxisSpin: number = Vector.length(Vector.cross(spin, axis));
      if (offAxisSpin > (FILM_REFINEMENT_ANGLE * Quaternion.DEG2RAD) / horizon)
        return refuseKernel("tilt", "spin", offAxisSpin, "spin the wheel around its axle");
      spin = Vector.scale(axis, Vector.dot(axis, spin));
    }
    rotation = Quaternion.multiply(shortestArcBetween(axle, axis), rotation);
    velocity = Vector.scale(forward, Vector.dot(forward, velocity));
    lateralPull = Math.abs(Vector.dot(axis, pull));
    pull = Vector.scale(forward, Vector.dot(forward, pull));
    if (props.spin === undefined)
      spin = Vector.scale(Vector.cross(normal, velocity), 1 / radius);
  }

  const initial: IAutoMovieMotionFrameSample = {
    transform: {
      position: Vector.addScaled(props.from.position, normal, -gap),
      rotation,
    },
    velocity,
    angularVelocity: spin,
    acceleration: { ...ZERO },
  };
  // Bullet d3afe76, RollingFrictionDemo and btSequentialImpulseConstraintSolver,
  // and Jolt 7f019b7, FrictionTest. Reduce Bullet's contact rows to one plane:
  // tangent friction supplies an impulse at -r*n, and rolling resistance
  // supplies a separate opposing torque. Sliding evolves the contact velocity.
  const traction: number = surface.friction * support;
  if (traction < lateralPull)
    return refuseKernel("surface", "surface.friction", surface.friction, "provide enough traction to hold the wheel's lane", {
      minimum: lateralPull / support,
      unit: "",
    });
  const grip: number =
    lateralPull === 0
      ? traction
      : Math.sqrt((traction - lateralPull) * (traction + lateralPull));
  const drag: number = surface.resistance * support;
  const slip: IAutoMovieVector3 = props.spin === undefined
    ? { ...ZERO }
    : Vector.addScaled(velocity, Vector.cross(spin, normal), -radius);
  const carry: number =
    gyration <= 1 ? gyration / (1 + gyration) : 1 / (1 + 1 / gyration);
  const slipBrake: number = grip / carry;
  const lock: number = physicalPropRollStop(slip, pull, slipBrake);
  let rolling: number = lock <= horizon ? start + lock : Infinity;
  const skidDuration: number = Math.min(lock, horizon);
  const skidding =
    skidDuration === 0
      ? null
      : preparePhysicalPropRollPhase(
          {
            from: initial,
            driver: slip,
            pull,
            brake: slipBrake,
            coast: Vector.scale(pull, 1 - carry),
            carry,
            spin: (v: IAutoMovieVector3, t: number): IAutoMovieVector3 =>
              Vector.addScaled(
                spin,
                Vector.cross(
                  normal,
                  Vector.addScaled(Vector.subtract(velocity, v), pull, t),
                ),
                1 / (gyration * radius),
              ),
          },
          skidDuration,
        );
  const skid = skidding?.value.at ?? null;

  const instants: IAutoMovieMotionTrajectory.IPlanInstant[] = [];
  let rest: number = Infinity;
  let last: number = end;
  let roll: ((t: number) => IAutoMovieMotionFrameSample) | null = null;
  let stopped: IAutoMovieMotionFrameSample = initial;
  function plan(): AutoMoviePhysicsProp.IRollPlan {
    return {
      start,
      end: last,
      rolling,
      rest,
      instants,
      at: (t: number): IAutoMovieMotionFrameSample => {
        if (t < start)
          return holdPhysicalProp(initial.transform.position, initial.transform.rotation);
        if (t >= last)
          return holdPhysicalProp(stopped.transform.position, stopped.transform.rotation);
        return t < rolling || roll === null
          ? skid!(t - start)
          : roll(t - rolling);
      },
    };
  }
  function partial(
    phase: IAutoMovieResult.IFailure<IPhysicalPropRollRead, IAutoMovieTrajectoryIntegrationError>,
    base: number,
  ): IAutoMovieResult.IFailure<AutoMoviePhysicsProp.IRollPlan, IAutoMovieTrajectoryIntegrationError> {
    last = base + phase.value.duration;
    stopped = phase.value.at(phase.value.duration);
    return {
      success: false,
      value: plan(),
      errors: phase.errors.map((error) => ({
        ...error,
        location: { filmTime: last, point: stopped.transform.position },
      })),
    };
  }
  if (skidding?.success === false) {
    rolling = Infinity;
    return partial(skidding, start);
  }
  if (rolling < Infinity) {
    const resistance: number = drag / (1 + gyration);
    const entry: IAutoMovieMotionFrameSample = skid === null
      ? initial
      : skid(lock);
    const joined: IAutoMovieVector3 = Vector.addScaled(
      Vector.addScaled(velocity, pull, lock * (1 - carry)),
      slip,
      -carry,
    );
    const drive: number = Vector.length(pull);
    const need: number =
      Vector.length(joined) === 0 && drag >= drive
        ? drive
        : drive * carry + resistance;
    if (grip < need)
      return refuseKernel("surface", "surface.friction", surface.friction, "provide enough traction for the no-slip constraint", {
        minimum: Math.hypot(need, lateralPull) / support,
        unit: "",
      });
    const twist: IAutoMovieVector3 = Vector.scale(
      normal,
      Vector.dot(spin, normal),
    );
    function rollingSpin(v: IAutoMovieVector3): IAutoMovieVector3 {
      return Vector.addScaled(twist, Vector.cross(normal, v), 1 / radius);
    }
    const rollingEntry: IAutoMovieMotionFrameSample = {
      ...entry,
      velocity: joined,
      angularVelocity: rollingSpin(joined),
    };
    const downhill: IAutoMovieVector3 = Vector.scale(pull, 1 / (1 + gyration));
    const stop: number = physicalPropRollStop(joined, downhill, resistance);
    const readTo: number = horizon - lock;
    const travel: number = Math.min(readTo, stop);
    const motion =
      preparePhysicalPropRollPhase(
        {
          from: rollingEntry,
          driver: joined,
          pull: downhill,
          brake: resistance,
          coast: { ...ZERO },
          carry: 1,
          spin: rollingSpin,
        },
        travel,
      );
    instants.push({ time: rolling, label: "rolling" });
    const moving = motion.value.at;
    roll = moving;
    if (!motion.success) return partial(motion, rolling);
    if (stop < Infinity && stop <= readTo) {
      stopped = moving(stop);
      if (Vector.length(twist) === 0) {
        rest = rolling + stop;
        last = rest;
        instants.push({ time: rest, label: "rest" });
      } else {
        const settling =
          preparePhysicalPropRollPhase(
            {
              from: {
                ...stopped,
                velocity: { ...ZERO },
                angularVelocity: twist,
              },
              driver: { ...ZERO },
              pull: { ...ZERO },
              brake: 0,
              coast: { ...ZERO },
              carry: 1,
              spin: (): IAutoMovieVector3 => ({ ...twist }),
            },
            readTo - stop,
          );
        const settled = settling.value.at;
        roll = (t: number): IAutoMovieMotionFrameSample =>
          t < stop ? moving(t) : settled(t - stop);
        if (!settling.success) return partial(settling, rolling + stop);
      }
    }
  }
  if (rest === Infinity && last < Infinity)
    stopped = roll === null ? skid!(horizon) : roll(horizon - lock);
  return { success: true, value: plan() };
}
