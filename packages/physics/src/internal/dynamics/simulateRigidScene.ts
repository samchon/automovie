import {
  AutoMovieGeometryViolationCollector,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieContactReceipt as Contact,
  IAutoMovieCompilerInspection,
  IAutoMoviePhysicalFrame,
  IAutoMoviePhysicalImpulseEvent,
  IAutoMoviePhysicalOwnershipEvent,
  IAutoMoviePhysicalSegmentState,
  IAutoMoviePhysicalSimulation,
  IAutoMoviePhysicalSimulationError,
  IAutoMovieResult,
  IAutoMoviePhysicalSimulationInput as Input,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IAutoMoviePhysicsHistory } from "../../physics/dynamics/IAutoMoviePhysicsHistory";
import { simulateFreeBodies } from "./simulateFreeBodies";

// PositionBasedDynamics aa62c44f0d43956452e1f960a40333ec2d6d3ea5
// PositionBasedDynamics/TimeIntegration.cpp:7-19 and
// PositionBasedDynamics/PositionBasedRigidBodyDynamics.cpp:2307-2380.
// A centered frictionless sphere on a horizontal plane has zero normal
// moment arm. Its normal effective mass equals its translational mass.
// JoltPhysics 7f019b73 Jolt/Physics/Constraints/ConstraintPart/SpringPart.h:37-86,
// UnitTests/Physics/PhysicsTests.cpp:585-627. The compliant skin uses the
// implicit spring impulse. The rigid core enforces the travel stop.
export function simulateRigidScene(
  input: Input.IInput,
): IAutoMovieResult<IAutoMoviePhysicsHistory & Omit<IAutoMovieCompilerInspection.ISimulation, "playback">, IAutoMoviePhysicalSimulationError,
  IAutoMoviePhysicalSimulation.IPrefix | null> {
  const frames: IAutoMoviePhysicalFrame[] = [];
  const contacts: Contact[] = [];
  const impulses: IAutoMoviePhysicalImpulseEvent[] = [];
  const ownership: IAutoMoviePhysicalOwnershipEvent[] = [];
  let recomputedSteps: number = 0;
  const { rate, duration, floor, floorBounds, gravity, substeps = 16 } = input;
  function refuse(kind: IAutoMoviePhysicalSimulationError["kind"], path: string, reason: string,
    filmTime = 0, subject?: string):
    IAutoMovieResult.IFailure<IAutoMoviePhysicalSimulation.IPrefix | null, IAutoMoviePhysicalSimulationError> {
    return {
      success: false,
      value: frames.length
        ? { rate, end: frames[frames.length - 1]!.time, frames }
        : null,
      errors: [
        {
          domain: "physical-simulation",
          kind,
          path,
          severity: "error",
          value: null,
          location: { filmTime, subject },
          reason,
          expected: "a covered fixed-step physical scene",
          fix: "Check segment properties and step limits.",
        },
      ],
    };
  }
  const steps = rate * duration;
  if (
    !Number.isSafeInteger(rate) ||
    rate <= 0 ||
    !Number.isSafeInteger(steps) ||
    steps <= 0 ||
    !Number.isInteger(substeps) ||
    substeps < 1 ||
    substeps > 128 ||
    !Number.isSafeInteger(steps * substeps)
  )
    return refuse("settings", "rate", "Step count and subdivision must cover the duration exactly.");
  if (
    ![input.maximumSteps, input.maximumSegments, input.checkpointEvery, input.yieldEvery]
      .every((n) => Number.isSafeInteger(n) && n > 0) ||
    steps > input.maximumSteps ||
    steps >= 0xffff_ffff ||
    input.maximumSegments < 1
  )
    return refuse("budget", "maximumSteps", "The requested frames or segments exceed the admitted limit.");
  const body = input.bodies[0];
  const segment = body?.profile.segments[0];
  const shape = segment?.shapes[0];
  if (
    input.bodies.reduce((total, row) => total + row.profile.segments.length, 0) >
    input.maximumSegments
  )
    return refuse("budget", "maximumSegments", "The scene exceeds the segment limit.");
  if (!body || !segment || !shape)
    return refuse("body", "bodies", "A physical playback requires a nonempty body and collider set.");
  for (const [i, row] of input.bodies.entries()) {
    const ids = new Set(row.profile.materials.map((entry) => entry.id));
    if (
      ids.size !== row.profile.materials.length ||
      row.profile.materials.some((
      entry,
    ) => !entry.id.trim())
    )
      return refuse("body", "bodies[" + i + "].profile.materials", "Material identities must be unique and nonblank.");
  }
  for (const [i, event] of input.impulses.entries())
    if (
      event.pointFrame !== undefined &&
      event.pointFrame !== "world" &&
      event.pointFrame !== "bone"
    )
      return refuse("target", "impulses[" + i + "].pointFrame", "Choose a world or bone application point.");
  if (input.bodies.length > 1 || body.profile.segments.length > 1 || segment.shapes.length > 1 ||
      input.forces?.length || input.impulses.some((event) => event.pointFrame === "bone") ||
      body.releaseOnContact || body.selfAvoidance || body.compensateGravity || body.actuation === "internal" ||
      body.targets.some((target) => (body.maximumRootForce && target.strength) || target.coupledGroup !== undefined ||
        target.releasedJointStrength || Object.keys(target.jointStrength ?? {}).length ||
        Object.keys(target.supportStrength ?? {}).length || target.unavailableSupports?.length) ||
      shape.kind !== "sphere" || V.length(segment.centerOfMass) !== 0 ||
      V.length(shape.transform.position) !== 0 || segment.contactShapes?.length ||
      (body.mode.kind === "simulated" && input.impulses.length && body.profile.materials.some(
        (m) => m.id === shape.material && !m.compliance && !m.restitution)))
    return simulateFreeBodies(input, substeps);
  if (input.bodies.length !== 1 || !body || !segment || body.profile.segments.length !== 1 ||
      segment.shapes.length !== 1 || shape?.kind !== "sphere" || body.profile.joints.length ||
      V.length(segment.centerOfMass) !== 0 || V.length(shape.transform.position) !== 0 ||
      segment.mass <= 0 || shape.radius <= 0)
    return refuse("body", "bodies", "This integration requires one centered spherical free body.");
  const { bone, mass } = segment;
  const { radius } = shape;
  const { id, mode } = body;
  if (
    !id.trim() ||
    id.includes("/") ||
    id === "floor" ||
    !bone.trim() ||
    !shape.id.trim()
  )
    return refuse("body", "bodies", "Require a distinct body identity and named segment and collider.");
  const material = body.profile.materials.find(
    (row) => row.id === shape.material,
  );
  if (!material || material.restitution < 0 || material.restitution > 1 ||
      material.compliance < 0 || material.damping < 0)
    return refuse("body", "materials", "The collider needs a finite admitted material.");
  const depth = material.compliance === 0 ? 0 : material.maximumCompression;
  if (
    depth === undefined ||
    depth < 0 ||
    depth >= radius ||
    (material.compliance > 0 &&
    depth <= 0)
  )
    return refuse("body", "maximumCompression", "The soft skin must leave a positive rigid core.");
  if (body.targets.length !== steps + 1 || body.targets.some((target) => !Object.hasOwn(target.segments, bone) ||
      Object.keys(target.segments).length !== 1 || target.strength < 0 || target.strength > 1 ||
      target.dynamicSegments?.some((item) => item !== bone)))
    return refuse("target", "targets", "Supply one complete target at every cache instant.");
  const collector = new AutoMovieGeometryViolationCollector();
  for (const [i, target] of body.targets.entries()) {
    const pose = target.segments[bone]!;
    collector.unitQuaternion("rotation", pose.rotation, "segment rotation");
    if (collector.items.length)
      return refuse("target", "targets[" + i + "]", "Each target must be finite with a unit rotation.", i / rate, id);
  }
  if (body.rootStiffness < 0 || body.rootDamping < 0 || body.maximumRootForce < 0 ||
      material.friction < 0)
    return refuse("body", "bodies", "Tracking and friction parameters are outside their ranges.");
  if (body.balance || body.supportTracking || body.rootTorque || body.releaseOnContact ||
      body.targets.some((target) => target.bindings?.length || target.pointBounds?.length ||
        (target.strength && body.maximumRootForce)))
    return refuse("target", "targets", "The requested controller requires an articulated solve.");
  if (mode.kind === "exaggerated" && (mode.gravity < 0 || mode.compliance <= 0 || mode.impulse <= 0 ||
      !mode.reason.trim()))
    return refuse("settings", "mode", "The reviewed response multipliers are invalid.");
  const gain = mode.kind === "exaggerated" ? mode.impulse : 1;
  const acceleration = V.scale(
    gravity,
    mode.kind === "exaggerated" ? mode.gravity : 1,
  );
  const compliance = material.compliance *
    (mode.kind === "exaggerated" ? mode.compliance : 1);
  const speed = rate * substeps;
  const dt: number = 1 / speed;
  const softness = compliance / (dt * (material.damping + dt));
  const { min, max } = floorBounds;
  if (min.x >= max.x || min.z >= max.z || floorBounds.thickness <= 0)
    return refuse("settings", "floorBounds", "The finite floor domain is invalid.");
  const dynamic = (index: number): boolean => mode.kind !== "kinematic" &&
    (body.targets[index]!.dynamicSegments?.includes(bone) ?? true);
  const first = body.targets[0]!.segments[bone]!;
  const state: IAutoMoviePhysicalSegmentState = {
    ...structuredClone(first),
    velocity: { x: 0, y: 0, z: 0 },
    angularVelocity: { x: 0, y: 0, z: 0 },
  };
  const events: Map<number, Input.IInputImpulse[]> = new Map();
  for (const event of input.impulses) {
    if (!Number.isSafeInteger(event.step) || event.step < 1 || event.step > steps ||
        event.body !== id || event.bone !== bone || !dynamic(event.step))
      return refuse("target", "impulses", "An impulse has no dynamic recipient at its interval.");
    let entries = events.get(event.step);
    if (!entries) events.set(event.step, entries = []);
    entries.push(event);
  }
  function save(time: number): void {
    frames.push({
      time,
      bodies: {
        [id]: {
          [bone]: {
            position: { ...state.position },
            rotation: { ...state.rotation },
            velocity: { ...state.velocity },
            angularVelocity: { ...state.angularVelocity },
          },
        },
      },
    });
  }
  function onFloor(p: Vector): boolean {
    return p.x - radius >= min.x &&
      p.x + radius <= max.x &&
      p.z - radius >= min.z &&
      p.z + radius <= max.z;
  }
  if (!onFloor(state.position))
    return refuse("floor-domain", "floorBounds", "The initial body leaves the floor domain.", 0, id);
  save(0);
  let active = dynamic(0);
  ownership.push({
    body: id,
    bone,
    time: 0,
    kind: active ? "dynamic" : "authored",
  });
  for (let k: number = 1; k <= steps; k++) {
    if (dynamic(k) !== active) {
      active = !active;
      ownership.push({
        body: id,
        bone,
        time: (k - 1) / rate,
        kind: active ? "dynamic" : "authored",
      });
    }
    const target = body.targets[k]!.segments[bone]!;
    if (!active) {
      if (!onFloor(target.position)) return refuse("floor-domain", "floorBounds",
        "An authored body leaves the floor domain.", k / rate, id);
      state.velocity =
        V.scale(V.subtract(target.position, state.position), rate);
      state.position = { ...target.position };
      state.rotation = { ...target.rotation };
      save(k / rate);
      continue;
    }
    ++recomputedSteps;
    for (const event of events.get(k) ?? []) {
      if (
        V.length(V.cross(V.subtract(event.point, state.position), event.impulse)) !==
        0
      )
        return refuse("target", "impulses", "An off-center impulse requires angular integration.", (k - 1) / rate, id);
      state.velocity = V.addScaled(state.velocity, event.impulse, gain / mass);
      impulses.push({ body: id, time: (k - 1) / rate });
    }
    for (let i: number = 0; i < substeps; i++) {
      const tick = (k - 1) * substeps + i;
      const start = tick / speed;
      const end = (tick + 1) / speed;
      state.velocity = V.addScaled(state.velocity, acceleration, dt);
      state.position = V.addScaled(state.position, state.velocity, dt);
      const p = state.position;
      if (!onFloor(p))
        return refuse("floor-domain", "floorBounds", "A predicted pose leaves the floor domain.", end, id);
      const separation: number = p.y - radius - floor;
      if (separation > 0) continue;
      if (material.friction && (state.velocity.x || state.velocity.z))
        return refuse("body", "materials", "Tangential friction requires angular integration.", end, id);
      const normal = { x: 0, y: 1, z: 0 };
      const point = { x: p.x, y: floor, z: p.z };
      const compression = Math.min(depth, -separation);
      const soft = !compliance ? 0 :
        Math.max(0, compression / (material.damping + dt) - state.velocity.y) / (1 / mass + softness);
      const applied = gain * soft;
      state.velocity.y += applied / mass;
      const hard = separation <= -depth
        ? Math.max(0, -state.velocity.y * mass * (1 + material.restitution))
        : 0;
      state.velocity.y += hard / mass;
      if (separation < -depth) p.y = floor + radius - depth;
      const impulse = hard + soft;
      const sample: Contact.ISample = {
        start, end, point, normal, separation, compression, impulse,
        ...(compliance ? { appliedImpulse: { a: 0, b: hard + applied },
          compliant: { point, normal, separation, appliedImpulse: { a: 0, b: applied } } } : {}),
      };
      const previous = contacts[contacts.length - 1];
      if (previous && previous.end === start) {
        previous.samples!.push(sample);
        previous.end = end;
        previous.impulse = previous.impulse! + impulse;
        previous.separation = Math.min(previous.separation, separation);
        previous.compression = Math.max(previous.compression, compression);
      } else contacts.push({
        id: `${id}:${bone}:${shape.id}:${tick}`, source: "solver", start, end,
        a: { body: "floor", bone: "floor", shape: "floor", material: "floor" },
        b: { body: id, bone, shape: shape.id, material: material.id },
        normal, point, separation, compression, impulse, samples: [sample],
      });
    }
    save(k / rate);
  }
  return {
    success: true,
    value: {
      frames,
      rate,
      end: duration,
      contacts,
      ownership,
      impulses,
      input: { ...input, substeps },
      recomputedSteps,
      tracking: [],
      steps: frames.map((frame) => ({
        frame,
        recovery: {},
        released: [],
        softened: [],
        balanceTargets: {},
      })),
    },
  };
}
