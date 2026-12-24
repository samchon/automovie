import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMoviePhysicalSimulationInput as Input,
  IAutoMovieQuaternion as Rotation,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IBody } from "./IBody";
import type { ILink } from "./ILink";
import { jointCoordinates } from "./jointCoordinates";

// JoltPhysics 7f019b73 ConstraintPart/SpringPart.h:36-86 and
// UnitTests/Physics/SixDOFConstraintTests.cpp:94-133. The root point
// coincides with the mass centre, so all three axes share one effective mass.
export function prepareActuation(
  policy: Input.IBody, root: IBody, bone: string, links: ILink[], rate: number, substeps: number,
  tracking: Input.IDiagnostic[], released: ReadonlySet<string>, softened: ReadonlyMap<string, number>,
): (step: number, tick: number, time: number) => void {
  const dt = 1 / (rate * substeps);
  const id = policy.id;
  const rootKey = id + "/" + bone;
  const joints = links.map((link) => {
    const { joint } = link;
    function goal(target: Input.ITarget): Rotation {
      const a = Q.multiply(target.segments[joint.parent]!.rotation, joint.parentFrame.rotation);
      const b = Q.multiply(target.segments[joint.child]!.rotation, joint.childFrame.rotation);
      return Q.multiply(Q.inverse(a), b);
    }
    return { link, goal, key: id + "/" + joint.child,
      sample: undefined as ReturnType<typeof Q.prepareSlerp> | undefined };
  });
  function strength(key: string, fraction: number, time: number): number {
    return (softened.get(key) ?? 0) > time
      ? Math.min(fraction, policy.complianceStrength)
      : fraction;
  }
  let activeStep: number = -1;
  let positionAt: ReturnType<typeof V.prepareLerp>;
  let velocity: Vector;
  return (step, tick, time) => {
    const before = policy.targets[step - 1]!;
    const target = policy.targets[step]!;
    const withdrawn = released.has(id);
    const fraction = (tick + 1) / substeps;
    const drive = withdrawn ? 0 : strength(rootKey, target.strength, time);
    if (drive && policy.maximumRootForce) {
      const k = drive * policy.rootStiffness;
      const c = drive * policy.rootDamping;
      if (activeStep !== step) {
        activeStep = step;
        const a = before.segments[bone]!.position;
        const b = target.segments[bone]!.position;
        positionAt = V.prepareLerp(a, b);
        velocity = V.scale(V.subtract(b, a), rate);
      }
      const position = positionAt(fraction);
      const error = V.subtract(
        position,
        V.addScaled(root.center, root.velocity, dt),
      );
      const demand: Vector = V.addScaled(
        V.scale(error, k),
        V.subtract(velocity, root.velocity),
        c,
      );
      const impulse = V.scale(
        demand,
        dt / (1 + dt * (c + dt * k) * root.inverseMass),
      );
      const size = V.length(impulse);
      const cap = drive * policy.maximumRootForce * dt;
      root.velocity =
        V.addScaled(root.velocity, impulse, root.inverseMass * (size > cap ? cap / size : 1));
    }
    const overrides = withdrawn
      ? (target.releasedJointStrength ?? target.jointStrength)
      : target.jointStrength;
    for (const row of joints) {
      const { link, key, goal } = row;
      const { joint, parent, child, parentFrame, childFrame } = link;
      const amount = strength(
        key,
        overrides && Object.hasOwn(overrides, joint.id)
          ? overrides[joint.id]!
          : withdrawn
            ? 0
            : target.strength,
        time,
      );
      if (!amount || !joint.axes.length) {
        link.motor = undefined;
        continue;
      }
      if (!tick || !link.motor) {
        const desired = goal(target);
        row.sample = Q.prepareSlerp(goal(before), desired);
        const a = Q.multiply(parent.orientation, parentFrame.rotation);
        const b = Q.multiply(child.orientation, childFrame.rotation);
        const diagnostic: Input.IDiagnostic = {
          body: id,
          joint: joint.id,
          time: step / rate,
          error: Q.angle(Q.multiply(Q.inverse(a), b), desired),
          saturated: [],
        };
        tracking.push(diagnostic);
        link.motor =
          { strength: amount, angles: jointCoordinates(row.sample(fraction), joint.order), diagnostic };
      } else {
        link.motor.strength = amount;
        link.motor.angles =
          jointCoordinates(row.sample!(fraction), joint.order);
      }
    }
  };
}
