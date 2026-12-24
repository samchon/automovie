import {
  AutoMovieGeometryMath,
  AutoMovieGeometryViolationCollector,
  AutoMovieGeometryPhysics as Geometry,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieContactReceipt as Contact,
  IAutoMovieCompilerInspection,
  IAutoMoviePhysicalFrame,
  IAutoMoviePhysicalImpulseEvent,
  IAutoMoviePhysicalOwnershipEvent,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalSimulationError,
  IAutoMoviePhysicalSimulationInput as Input,
  IAutoMovieRigidTransform as Pose,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IBody } from "../xpbd/IBody";
import type { ILink } from "../xpbd/ILink";
import { admitJointAxes } from "../xpbd/admitJointAxes";
import { massBody } from "../xpbd/massBody";
import { prepareActuation } from "../xpbd/prepareActuation";
import { prepareBoxStep } from "../xpbd/prepareBoxStep";
import { principalProduct } from "../xpbd/principalProduct";
import type { simulateRigidScene } from "./simulateRigidScene";

export function simulateFreeBodies(
  input: Input.IInput,
  substeps: number,
): ReturnType<typeof simulateRigidScene> {
  const { floor, floorBounds: { min, max, thickness }, gravity, duration, rate } = input;
  const count: number = duration * rate;
  const speed: number = rate * substeps;
  const frames: IAutoMoviePhysicalFrame[] = [];
  const contacts: Contact[] = [];
  const ownership: IAutoMoviePhysicalOwnershipEvent[] = [];
  const impulses: IAutoMoviePhysicalImpulseEvent[] = [];
  const released = new Set<string>();
  const softened = new Map<string, number>();
  const tracking: Input.IDiagnostic[] = [];
  const steps: IAutoMovieCompilerInspection.IStep[] = [];
  const controllers: ReturnType<typeof prepareActuation>[] = [];
  const policies = new Map(input.bodies.map((body) => [body.id, body]));
  const shapeSets = new Map<string, Set<string>>([
    ["floor", new Set(["floor"])],
  ]);
  function refuse(kind: IAutoMoviePhysicalSimulationError["kind"], path: string, reason: string,
    filmTime = 0, subject?: string):
    ReturnType<typeof simulateRigidScene> {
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
          reason,
          location: { filmTime, subject },
          expected: "admitted fixed-step rigid motion",
          fix: "Check the body, material and requested controller.",
        },
      ],
    };
  }
  const zero: Vector = { x: 0, y: 0, z: 0 };
  const halfExtents: Vector = {
    x: (max.x - min.x) / 2,
    y: thickness / 2,
    z: (max.z - min.z) / 2,
  };
  const center: Vector = {
    x: min.x + halfExtents.x,
    y: floor - halfExtents.y,
    z: min.z + halfExtents.z,
  };
  // Floor span subtraction and midpoint addition can overflow binary64 for extreme finite bounds.
  if (
    halfExtents.x <= 0 || halfExtents.y <= 0 || halfExtents.z <= 0 ||
    AutoMovieGeometryMath.overflowsBinary64(halfExtents.x) ||
    AutoMovieGeometryMath.overflowsBinary64(halfExtents.y) ||
    AutoMovieGeometryMath.overflowsBinary64(halfExtents.z) ||
    AutoMovieGeometryMath.overflowsBinary64(center.x) ||
    AutoMovieGeometryMath.overflowsBinary64(center.y) ||
    AutoMovieGeometryMath.overflowsBinary64(center.z)
  )
    return refuse("settings", "floorBounds", "The finite floor needs positive dimensions.");
  const ground: IAutoMoviePhysicalShape = {
    id: "floor",
    material: "floor",
    kind: "box",
    halfExtents,
    transform: { position: zero, rotation: Q.identity() },
  };
  const bodies: IBody[] = [
    massBody(
      {
        mass: null,
        center,
        orientation: Q.identity(),
        halfExtents,
        shape: ground,
        friction: 0,
        restitution: 0,
      },
      0,
      zero,
    ),
  ];
  const sides: Contact.IA[] = [
    { body: "floor", bone: "floor", shape: "floor", material: "floor" },
  ];
  const indices: Map<string, Map<string, number>> = new Map();
  const links: ILink[] = [];
  const excluded: Set<number> = new Set();
  const width: number = 1 +
    input.bodies.reduce((n, body) => n + body.profile.segments.length, 0);
  const principalFrames: Pose[] = [];
  const origins: ((frame: Pose) => Pose)[] = [];
  const bounds: ReturnType<typeof Geometry.preparePhysicalShapeBounds>[][] = [];
  const issues = new AutoMovieGeometryViolationCollector();
  for (const [i, body] of input.bodies.entries()) {
    const path: string = "bodies[" + i + "]";
    const { id, profile, targets } = body;
    if (!id.trim() || id.includes("/") || id === "floor" || indices.has(id) || !profile.segments.length ||
        profile.joints.length !== profile.segments.length - 1)
      return refuse("body", path, "Require distinct body identities and one connected tree per body.");
    const bones: Map<string, number> = new Map();
    indices.set(id, bones);
    if (body.mode.kind !== "simulated" || body.balance || body.supportTracking || body.rootTorque ||
        body.selfAvoidance || body.compensateGravity || body.actuation === "internal")
      return refuse("target", path, "This request requires a separate tracking or recovery controller.");
    if (body.rootStiffness < 0 || body.rootDamping < 0 || body.maximumRootForce < 0 ||
        body.complianceDuration < 0 || body.complianceStrength < 0 || body.complianceStrength > 1)
      return refuse("target", path, "Require nonnegative gains, force and duration and a unit tracking fraction.");
    const movable = new Set(
      profile.joints.filter((joint) => joint.axes.length).map(
        (joint) => joint.id,
      ),
    );
    if (targets.length !== count + 1)
      return refuse("target", path + ".targets", "Supply all output samples including the initial pose.");
    for (const [k, target] of targets.entries()) {
      if (Object.keys(target.segments).length !== profile.segments.length ||
          target.strength < 0 || target.strength > 1 ||
          (target.strength &&
            !movable.size &&
            profile.joints.length &&
            !body.maximumRootForce) ||
          target.bindings?.length || target.pointBounds?.length || target.coupledGroup !== undefined ||
          (target.releasedJointStrength &&
            !body.releaseOnContact) || target.unavailableSupports?.length ||
          Object.keys(target.supportStrength ?? {}).length ||
          [target.jointStrength, target.releasedJointStrength].some((map) => map &&
            Object.entries(map).some(([name, value]) => !movable.has(name) || value < 0 || value > 1)) ||
          (target.dynamicSegments && (target.dynamicSegments.length !== profile.segments.length ||
            new Set(target.dynamicSegments).size !== profile.segments.length)))
        return refuse("target", path + ".targets[" + k + "]",
          "Require complete dynamic segments and independent drives.", k / rate, id);
    }
    const base: number = bodies.length;
    const shapeIds = new Set<string>();
    shapeSets.set(id, shapeIds);
    const materials = new Map(profile.materials.map((row) => [row.id, row]));
    for (const segment of profile.segments) {
      if (bones.has(segment.bone) || !segment.shapes.length)
        return refuse("body", path, "Each segment needs a distinct bone and at least one massive collider.");
      const { bone, mass, inertia, centerOfMass, inertiaRotation } = segment;
      if (!bone.trim() || mass <= 0 || inertia.x > inertia.y + inertia.z ||
          inertia.y > inertia.z + inertia.x || inertia.z > inertia.x + inertia.y)
        return refuse("body", path + ".profile", "Require an admitted principal tensor and rigid inelastic material.");
      issues.unitQuaternion(path, segment.neutral.rotation, "neutral frame");
      issues.unitQuaternion(path, inertiaRotation, "inertia frame");
      const principal: Pose = {
        position: centerOfMass,
        rotation: inertiaRotation,
      };
      const relative = Rigid.prepareRelative(principal);
      const colliders: NonNullable<IBody["attachments"]> = [];
      for (const shape of [...segment.shapes, ...segment.contactShapes ?? []]) {
        const material = materials.get(shape.material);
        if (!material || !material.id.trim() || !shape.id.trim() || shapeIds.has(shape.id) ||
            material.compliance !== 0 || material.restitution !== 0 ||
            material.friction < 0 || material.damping < 0)
          return refuse("body", path + ".profile.segments", "Require unique colliders with rigid inelastic materials.");
        if (shape.kind === "box" ? Math.min(shape.halfExtents.x, shape.halfExtents.y, shape.halfExtents.z) <= 0
          : shape.kind === "hull" ? !shape.hull
          : shape.radius <= 0 || (shape.kind === "capsule" && shape.halfLength < 0))
          return refuse("body", path + ".profile.segments", "Require positive convex dimensions or a compiled hull.");
        issues.unitQuaternion(path, shape.transform.rotation, "shape frame");
        shapeIds.add(shape.id);
        colliders.push({
          shape: { ...shape, transform: relative(shape.transform) },
          friction: material.friction,
        });
      }
      if (issues.items.length)
        return refuse("body", path, "One of the supplied frames has a non-unit rotation.");
      for (const [k, target] of targets.entries()) {
        const pose: Pose | undefined = target.segments[bone];
        if (!Object.hasOwn(target.segments, bone) || !pose ||
            (target.dynamicSegments && !target.dynamicSegments.includes(bone)))
          return refuse("target", path + ".targets[" + k + "]", "Require a posed dynamic segment at every tick.", k / rate, id);
        issues.unitQuaternion(path, pose.rotation, "segment rotation");
        if (issues.items.length)
          return refuse("target", path + ".targets[" + k + "]", "Require a unit segment rotation.", k / rate, id);
      }
      const start: Pose = Rigid.prepareCompose(targets[0]!.segments[bone]!)(
        principal,
      );
      const shape = segment.shapes[0]!;
      const aligned: boolean = V.equals(centerOfMass, shape.transform.position) &&
        V.equals(inertiaRotation, shape.transform.rotation) && inertiaRotation.w === shape.transform.rotation.w;
      const index: number = bodies.length;
      try {
        bodies.push(
          massBody(
            {
              center: start.position,
              orientation: start.rotation,
              mass,
              ...colliders[0]!,
              restitution: 0,
              ...(aligned && shape.kind === "box" ? { halfExtents: shape.halfExtents } : {}),
            },
            index,
            inertia,
          ),
        );
      } catch (error) {
        if (!(error instanceof RangeError)) throw error;
        return refuse("body", path, error.message);
      }
      bodies[index]!.attachments = colliders.slice(1);
      bounds.push(
        colliders.map((row) => Geometry.preparePhysicalShapeBounds(row.shape)),
      );
      origins.push(Rigid.prepareParent(principal));
      principalFrames.push(principal);
      bones.set(bone, index);
      sides.push({ body: id, bone, shape: shape.id, material: shape.material });
      ownership.push({ body: id, bone, kind: "dynamic", time: 0 });
    }
    const parents: Map<number, number> = new Map();
    const firstLink = links.length;
    const ids: Set<string> = new Set();
    for (const joint of profile.joints) {
      const a = bones.get(joint.parent);
      const b = bones.get(joint.child);
      const location: string = path + ".profile.joints." + joint.id;
      if (!a || !b || ids.has(joint.id) || !joint.id.trim() || parents.has(b))
        return refuse("relationship", location, "A joint requires distinct identity and one parent per child.");
      for (
        let previous: number | undefined = a;
        previous !== undefined;
        previous = parents.get(previous)
      )
        if (previous === b)
          return refuse("relationship", location, "A joint closes a cycle.");
      if (joint.range || joint.swingTwist || !admitJointAxes(joint))
        return refuse("relationship", location, "Require independent angular limits in a nonsingular joint chart.");
      issues.unitQuaternion(
        location,
        joint.parentFrame.rotation,
        "parent anchor",
      );
      issues.unitQuaternion(
        location,
        joint.childFrame.rotation,
        "child anchor",
      );
      const p: Vector = Rigid.preparePoint(profile.segments[a - base]!.neutral)(
        joint.parentFrame.position,
      );
      const q: Vector = Rigid.preparePoint(profile.segments[b - base]!.neutral)(
        joint.childFrame.position,
      );
      if (issues.items.length || V.distance(p, q) > 1e-8)
        return refuse("relationship", location, "The joint anchors must coincide in the neutral profile.");
      ids.add(joint.id);
      parents.set(b, a);
      links.push({
        joint,
        parent: bodies[a]!,
        child: bodies[b]!,
        parentFrame: Rigid.prepareRelative(principalFrames[a - 1]!)(
          joint.parentFrame,
        ),
        childFrame: Rigid.prepareRelative(principalFrames[b - 1]!)(
          joint.childFrame,
        ),
      });
      excluded.add(Math.min(a, b) * width + Math.max(a, b));
    }
    const root = profile.segments.find(
      (row) => !parents.has(bones.get(row.bone)!),
    )!;
    if (
      body.maximumRootForce &&
      V.length(root.centerOfMass) &&
      targets.some((
      row,
    ) => row.strength)
    )
      return refuse("target", path, "An offset root motor needs coupled translational and angular response.");
    if ((body.maximumRootForce || movable.size) && targets.some((target) =>
      target.strength || target.jointStrength || target.releasedJointStrength))
      controllers.push(prepareActuation(body, bodies[bones.get(root.bone)!]!, root.bone, links.slice(firstLink),
        rate, substeps, tracking, released, softened));
    for (const pair of profile.collisionExclusions ?? []) {
      const a = bones.get(pair.a);
      const b = bones.get(pair.b);
      if (!a || !b || a === b || !pair.reason.trim())
        return refuse("relationship", path + ".profile.collisionExclusions", "A named pair and a reason are required.");
      excluded.add(Math.min(a, b) * width + Math.max(a, b));
    }
  }
  for (const [i, body] of input.bodies.entries()) {
    const trigger = body.releaseOnContact;
    if (!trigger) continue;
    const { start, end, otherBody, shapes, otherShapes } = trigger;
    if (start < 0 || end < start || end > duration || otherBody === body.id ||
        !shapes.length || !otherShapes.length || new Set(shapes).size !== shapes.length ||
        new Set(otherShapes).size !== otherShapes.length ||
        shapes.some((shape) => !shapeSets.get(body.id)!.has(shape)) ||
        otherShapes.some((shape) => !shapeSets.get(otherBody)?.has(shape)))
      return refuse("relationship", "bodies[" + i + "].releaseOnContact", "Require a covered interval and two named shape sets.");
  }
  function contact(side: Contact.IA, other: Contact.IA, end: number): void {
    const body = policies.get(side.body);
    if (!body) return;
    const trigger = body.releaseOnContact;
    // A solver sample becomes observable only at its completed native boundary.
    if (trigger && end >= trigger.start && end <= trigger.end && trigger.otherBody === other.body &&
        trigger.shapes.includes(side.shape) && trigger.otherShapes.includes(other.shape))
      released.add(body.id);
    if (
      body.complianceDuration &&
      (body.maximumRootForce ||
      body.profile.joints.length)
    )
      softened.set(side.body + "/" + side.bone, end + body.complianceDuration);
  }
  const events: Map<number, Input.IInputImpulse[]> = new Map();
  const loads: { first: number; last: number; body: IBody; arm: Vector; impulse: Vector }[] = [];
  function arm(index: number, point: Vector): Vector {
    const principal = principalFrames[index - 1]!;
    return Q.rotateVector(
      Q.inverse(principal.rotation),
      V.subtract(point, principal.position),
    );
  }
  // qu3e 1f519c95 src/dynamics/q3Body.cpp:197-220. Integrate world newtons
  // over one native step and transform the current moment to principal axes.
  function apply(body: IBody, lever: Vector, impulse: Vector): void {
    const local = Q.rotateVector(
      Q.inverse(body.orientation),
      V.cross(lever, impulse),
    );
    body.spin =
      V.add(body.spin, Q.rotateVector(body.orientation, principalProduct(body.inverseInertia, local)));
    body.velocity = V.addScaled(body.velocity, impulse, body.inverseMass);
  }
  for (const [i, load] of (input.forces ?? []).entries()) {
    const index = indices.get(load.body)?.get(load.bone);
    const first = Math.round(load.start * rate);
    const last = Math.round(load.end * rate);
    if (
      !index ||
      first < 0 ||
      last <= first ||
      last > count ||
      first / rate !== load.start ||
      last / rate !== load.end
    )
      return refuse("target", "forces[" + i + "]", "A force needs a dynamic recipient and whole output intervals.");
    loads.push({
      first,
      last,
      body: bodies[index]!,
      arm: arm(index, load.point),
      impulse: V.scale(load.force, 1 / speed),
    });
  }
  for (const [i, event] of input.impulses.entries()) {
    const index: number | undefined = indices.get(event.body)?.get(event.bone);
    if (!index || sides[index]!.bone !== event.bone || !Number.isSafeInteger(event.step) ||
        event.step < 1 || event.step > count)
      return refuse("target", "impulses[" + i + "]", "An impulse requires a dynamic recipient and an output interval.");
    let entries = events.get(event.step);
    if (!entries) events.set(event.step, entries = []);
    entries.push(event);
  }
  function outside(): string | undefined {
    for (let i: number = 1; i < bodies.length; ++i) {
      const body: IBody = bodies[i]!;
      for (const measure of bounds[i - 1]!) {
        const box = measure({
          position: body.center,
          rotation: body.orientation,
        });
        if (box.min.x < min.x || box.max.x > max.x || box.min.z < min.z || box.max.z > max.z ||
            box.max.y < floor - thickness) return sides[i]!.body;
      }
    }
    return undefined;
  }
  function save(time: number): void {
    const records: IAutoMoviePhysicalFrame["bodies"] = Object.create(null);
    for (let i: number = 1; i < bodies.length; ++i) {
      const { center, orientation, velocity, spin } = bodies[i]!;
      const { body, bone } = sides[i]!;
      const pose: Pose = origins[i - 1]!({
        position: center,
        rotation: orientation,
      });
      const segments: IAutoMoviePhysicalFrame["bodies"][string] = records[body] ??=
        Object.create(null);
      segments[bone] = {
        ...pose, angularVelocity: { ...spin }, velocity: V.add(velocity, V.cross(spin, V.subtract(pose.position, center))),
      };
    }
    const frame = { time, bodies: records };
    frames.push(frame);
    for (const [key, end] of softened) if (time >= end) softened.delete(key);
    steps.push({
      frame,
      recovery: {},
      softened: [...softened],
      released: [...released],
      balanceTargets: {},
    });
  }
  const initial = outside();
  if (initial)
    return refuse("floor-domain", "floorBounds", "An initial shape leaves the floor domain.", 0, initial);
  save(0);
  const advance = prepareBoxStep(
    bodies,
    gravity,
    1 / speed,
    1,
    links,
    excluded,
  );
  for (let step: number = 1; step <= count; ++step) {
    for (const event of events.get(step) ?? []) {
      const body: IBody = bodies[indices.get(event.body)!.get(event.bone)!]!;
      apply(
        body,
        event.pointFrame === "bone"
          ? Q.rotateVector(body.orientation, arm(body.index, event.point))
          : V.subtract(event.point, body.center),
        event.impulse,
      );
      impulses.push({ body: event.body, time: (step - 1) / rate });
    }
    for (let k: number = 0; k < substeps; ++k) {
      const tick: number = (step - 1) * substeps + k;
      const start: number = tick / speed;
      const end: number = (tick + 1) / speed;
      try {
        for (const load of loads) if (load.first < step && step <= load.last)
          apply(load.body, Q.rotateVector(load.body.orientation, load.arm), load.impulse);
        for (const control of controllers) control(step, k, start);
        for (const row of advance()) {
          if (!row.impulse) continue;
          const { a, b, point, normal, separation, impulse } = row;
          const first = row.shapeA ?? a.shape;
          const second = row.shapeB ?? b.shape;
          if (!first || !second)
            throw new RangeError("A solver impulse requires both contact shapes.");
          const sideA = {
            ...sides[a.index]!,
            shape: first.id,
            material: first.material,
          };
          const sideB = {
            ...sides[b.index]!,
            shape: second.id,
            material: second.material,
          };
          if (row.impulseA > 0) contact(sideA, sideB, end);
          if (row.impulseB > 0) contact(sideB, sideA, end);
          contacts.push({
            id: `${a.index}:${b.index}:${tick}:${contacts.length}`,
            a: sideA,
            b: sideB,
            source: "solver",
            start,
            end,
            point,
            normal,
            separation,
            compression: 0,
            impulse,
            samples: [
              {
                start,
                end,
                point,
                normal,
                separation,
                compression: 0,
                impulse,
                appliedImpulse: { a: row.impulseA, b: row.impulseB },
              },
            ],
          });
        }
      } catch (error) {
        if (!(error instanceof RangeError)) throw error;
        return refuse("body", "steps[" + step + "]", error.message, end);
      }
      const escaped = outside();
      if (escaped)
        return refuse("floor-domain", "floorBounds", "A predicted collider leaves the floor domain.", end, escaped);
    }
    save(step / rate);
  }
  return {
    success: true,
    value: {
      input: { ...input, substeps },
      rate,
      end: duration,
      frames,
      contacts,
      impulses,
      ownership,
      tracking,
      recomputedSteps: count,
      steps,
    },
  };
}
