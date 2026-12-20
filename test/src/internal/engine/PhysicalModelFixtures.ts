import {
  AutoMovieGeometryDefaultJointAxes,
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryJointRomOperations,
  AutoMovieGeometryMath,
  AutoMovieGeometryPhysics,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieBone,
  IAutoMovieCombinePhysicalMassProperties,
  IAutoMovieJointAxes,
  IAutoMovieJointConstraint,
  IAutoMovieModel,
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalJointAxis,
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
  IAutoMoviePhysicalProfile as P,
} from "@automovie/interface";

import { createAutoMovieStickman } from "./createAutoMovieStickman";
import { material } from "./material";

/**
 * Existing model consumer and a species-neutral four-support primitive
 * assembly.
 */
export namespace PhysicalModelFixtures {
  /**
   * The existing thirteen-part model, with all masses and joints derived by
   * Engine.
   */
  export function stickman(): { model: IAutoMovieModel; profile: P } {
    const model: IAutoMovieModel = createAutoMovieStickman({
      id: "physical-stickman",
      height: 1.8,
      headRadius: 0.12,
      limbRadius: 0.04,
      material: material("solid"),
    });
    const profile: P = deriveStickmanProfile(model, {
      density: 1000,
      material: "solid",
      materials: [
        {
          id: "solid",
          friction: 0.7,
          restitution: 0,
          compliance: 0,
          damping: 0,
        },
      ],
      actuator: {
        frequency: 20,
        dampingRatio: 1,
        torquePerKg: 50,
        passiveRate: 5,
      },
      provenance:
        "Existing schematic stickman primitive parts, uniform declared density, canonical rig angular constraints; caller-declared passive joint friction.",
    });
    return { model, profile };
  }
  /**
   * The four-support primitive's stance knee flexion, radians: 45 degrees keeps
   * each two-link leg's Jacobian well conditioned (condition number about 6 for
   * equal links, against 9.4 at 30 degrees and a singular straight leg, which
   * cannot shift vertical load between its feet by joint torque), as balancing
   * legs stand with bent knees.
   */
  const KNEE: number = Math.PI / 4;

  /**
   * Four two-link legs and feet permit a genuine recovery step; primitive
   * masses total eight kilograms.
   */
  export function quadrupod(): P {
    function component(
      bone: string,
      dimensions: [number, number, number],
      position: IAutoMovieRigidTransform["position"],
      density: number,
      rotation: IAutoMovieRigidTransform["rotation"] = {
        x: 0,
        y: 0,
        z: 0,
        w: 1,
      },
    ): IAutoMoviePhysicalSegment {
      const [width, height, depth]: [number, number, number] = dimensions;
      const mass: number = width * height * depth * density;
      return {
        bone,
        mass,
        neutral: { position, rotation },
        centerOfMass: { x: 0, y: 0, z: 0 },
        inertia: {
          x: (mass * (height ** 2 + depth ** 2)) / 12,
          y: (mass * (width ** 2 + depth ** 2)) / 12,
          z: (mass * (width ** 2 + height ** 2)) / 12,
        },
        inertiaRotation: { x: 0, y: 0, z: 0, w: 1 },
        shapes: [
          {
            id: bone,
            kind: "box",
            halfExtents: { x: width / 2, y: height / 2, z: depth / 2 },
            material: "solid",
            transform: {
              position: { x: 0, y: 0, z: 0 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            },
          },
        ],
      };
    }
    // Each leg bends its knee outward along z by KNEE, thigh and shank each
    // leaning half of it, so its ankle stays under its hip and the body
    // stands lower by the legs' shortening.
    const LINK: number = 0.45;
    const lean: number = KNEE / 2;
    const drop: number = 2 * LINK * (1 - Math.cos(lean));
    function turn(angle: number): IAutoMovieRigidTransform["rotation"] {
      return {
        x: Math.sin(angle / 2),
        y: 0,
        z: 0,
        w: Math.cos(angle / 2),
      };
    }
    const root: IAutoMoviePhysicalSegment = component(
      "body",
      [0.7, 0.2, 0.6],
      { x: 0, y: 1.05 - drop, z: 0 },
      4 / (0.7 * 0.2 * 0.6),
    );
    const anchors: Map<string, IAutoMovieVector3> = new Map();
    const supports: IAutoMoviePhysicalSegment[] = Array.from(
      { length: 4 },
      (_: unknown, index: number): IAutoMoviePhysicalSegment[] => {
        const x: number = index < 2 ? 0.35 : -0.35;
        const z: number = index % 2 === 0 ? 0.3 : -0.3;
        const side: number = Math.sign(z);
        const hip: IAutoMovieVector3 = { x, y: 1 - drop, z };
        const knee: IAutoMovieVector3 = {
          x,
          y: hip.y - LINK * Math.cos(lean),
          z: z + side * LINK * Math.sin(lean),
        };
        const ankle: IAutoMovieVector3 = { x, y: 0.1, z };
        anchors.set(`upper-${index}`, hip);
        anchors.set(`lower-${index}`, knee);
        anchors.set(`support-${index}`, ankle);
        return [
          component(
            `upper-${index}`,
            [0.1, LINK, 0.1],
            {
              x,
              y: (hip.y + knee.y) / 2,
              z: (hip.z + knee.z) / 2,
            },
            0.4 / (0.1 * LINK * 0.1),
            turn(-side * lean),
          ),
          component(
            `lower-${index}`,
            [0.1, LINK, 0.1],
            {
              x,
              y: (knee.y + ankle.y) / 2,
              z: (knee.z + ankle.z) / 2,
            },
            0.4 / (0.1 * LINK * 0.1),
            turn(side * lean),
          ),
          component(
            `support-${index}`,
            [0.24, 0.1, 0.2],
            { x, y: 0.05, z },
            0.2 / (0.24 * 0.1 * 0.2),
          ),
        ];
      },
    ).flat();
    const segments: IAutoMoviePhysicalSegment[] = [root, ...supports];
    // Each joint's frames meet at its anchor and agree with the world at the
    // neutral stance, so the bent stance is every joint's zero.
    function frame(
      segment: IAutoMoviePhysicalSegment,
      anchor: IAutoMovieVector3,
    ): IAutoMovieRigidTransform {
      const inverse: IAutoMovieRigidTransform["rotation"] =
        AutoMovieGeometryQuaternion.inverse(segment.neutral.rotation);
      return {
        position: AutoMovieGeometryQuaternion.rotateVector(
          inverse,
          AutoMovieGeometryVector3.subtract(anchor, segment.neutral.position),
        ),
        rotation: inverse,
      };
    }
    const joints: IAutoMoviePhysicalJoint[] = supports.map(
      (segment: (typeof supports)[number]): IAutoMoviePhysicalJoint => {
        const index: string = segment.bone.split("-")[1]!;
        const parent: IAutoMoviePhysicalSegment = segments.find(
          (candidate: (typeof segments)[number]): boolean =>
            candidate.bone ===
            (segment.bone.startsWith("upper")
              ? "body"
              : segment.bone.startsWith("lower")
                ? `upper-${index}`
                : `lower-${index}`),
        )!;
        const anchor: IAutoMovieVector3 = anchors.get(segment.bone)!;
        return {
          id: segment.bone,
          parent: parent.bone,
          child: segment.bone,
          parentFrame: frame(parent, anchor),
          childFrame: frame(segment, anchor),
          axes: (["x", "z"] as const).map(
            (axis: "x" | "z"): IAutoMoviePhysicalJointAxis => ({
              axis,
              minimum: -1.5,
              maximum: 1.5,
              stiffness: 100,
              damping: 10,
              maximumTorque: 100,
              channel: `${segment.bone}.${axis}`,
            }),
          ),
        };
      },
    );
    return {
      id: "four-support-rig",
      mass: 8,
      centerOfMass: {
        x: 0,
        y:
          segments.reduce(
            (sum: number, segment: IAutoMoviePhysicalSegment): number =>
              sum + segment.mass * segment.neutral.position.y,
            0,
          ) / 8,
        z: 0,
      },
      segments,
      joints,
      materials: [
        {
          id: "solid",
          friction: 0.8,
          restitution: 0,
          compliance: 0,
          damping: 0,
        },
      ],
      provenance:
        "Four one-kilogram primitive upper/lower/foot chains and a four-kilogram primitive trunk; no species proportions or presets.",
    };
  }
}

interface IStickmanProfileOptions {
  density: number;
  material: string;
  materials: P["materials"];
  actuator: {
    frequency: number;
    dampingRatio: number;
    torquePerKg: number;
    passiveRate: number;
  };
  provenance: string;
}

/**
 * Derive an explicit physical profile for the schematic thirteen-bone stickman
 * using `@automovie/geometry` mass aggregation and canonical joint axes.
 */
function deriveStickmanProfile(
  model: IAutoMovieModel,
  options: IStickmanProfileOptions,
): P {
  const identity: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const skeletonBones: readonly IAutoMovieBone[] = model.skeleton?.bones ?? [];
  const neutrals: Map<string, IAutoMovieRigidTransform> = new Map();
  for (const bone of skeletonBones) {
    const parent: IAutoMovieRigidTransform | undefined =
      bone.parent === null ? undefined : neutrals.get(bone.parent);
    const position: IAutoMovieVector3 =
      parent === undefined
        ? { ...bone.rest.translation }
        : AutoMovieGeometryVector3.add(
            parent.position,
            AutoMovieGeometryQuaternion.rotateVector(
              parent.rotation,
              bone.rest.translation,
            ),
          );
    const rotation: IAutoMovieQuaternion =
      parent === undefined
        ? { ...bone.rest.rotation }
        : AutoMovieGeometryQuaternion.multiply(
            parent.rotation,
            bone.rest.rotation,
          );
    neutrals.set(bone.bone, { position, rotation });
  }
  const segments: IAutoMoviePhysicalSegment[] = skeletonBones.map(
    (bone: IAutoMovieBone): IAutoMoviePhysicalSegment => {
      const neutral: IAutoMovieRigidTransform = neutrals.get(bone.bone)!;
      const parts: IAutoMovieModel["parts"] = model.parts.filter(
        (part: IAutoMovieModel["parts"][number]): boolean =>
          part.attachedBone === bone.bone,
      );
      const shapes: IAutoMoviePhysicalShape[] = [];
      const aggregated: IAutoMovieCombinePhysicalMassProperties.IPart[] = [];
      for (const part of parts) {
        if (part.geometry.type !== "primitive")
          throw new Error(`Expected primitive stickman part: ${part.id}`);
        const shape: typeof part.geometry.shape = part.geometry.shape;
        const position: IAutoMovieVector3 = part.transform?.translation ?? zero;
        const rotation: IAutoMovieQuaternion =
          part.transform?.rotation ?? identity;
        let mass: number;
        let inertia: IAutoMovieVector3;
        let collider: IAutoMoviePhysicalShape;
        if (shape.type === "box") {
          mass = shape.width * shape.height * shape.depth * options.density;
          inertia = {
            x: (mass * (shape.height ** 2 + shape.depth ** 2)) / 12,
            y: (mass * (shape.width ** 2 + shape.depth ** 2)) / 12,
            z: (mass * (shape.width ** 2 + shape.height ** 2)) / 12,
          };
          collider = {
            id: part.id,
            kind: "box",
            halfExtents: {
              x: shape.width / 2,
              y: shape.height / 2,
              z: shape.depth / 2,
            },
            material: options.material,
            transform: { position, rotation },
          };
        } else if (shape.type === "sphere") {
          const integrated: AutoMovieGeometryPhysics.ICapsuleMass =
            AutoMovieGeometryPhysics.capsuleMass(shape.radius, 0);
          mass = integrated.volume * options.density;
          inertia = {
            x: mass * integrated.inertia.x,
            y: mass * integrated.inertia.y,
            z: mass * integrated.inertia.z,
          };
          collider = {
            id: part.id,
            kind: "sphere",
            radius: shape.radius,
            material: options.material,
            transform: { position, rotation },
          };
        } else if (shape.type === "capsule") {
          const halfLength: number = shape.height / 2;
          const integrated: AutoMovieGeometryPhysics.ICapsuleMass =
            AutoMovieGeometryPhysics.capsuleMass(shape.radius, halfLength);
          mass = integrated.volume * options.density;
          inertia = {
            x: mass * integrated.inertia.x,
            y: mass * integrated.inertia.y,
            z: mass * integrated.inertia.z,
          };
          collider = {
            id: part.id,
            kind: "capsule",
            radius: shape.radius,
            halfLength,
            material: options.material,
            transform: { position, rotation },
          };
        } else {
          throw new Error(`Unsupported stickman primitive shape: ${shape.type}`);
        }
        shapes.push(collider);
        aggregated.push({
          mass,
          centerOfMass: position,
          inertia,
          inertiaRotation: rotation,
        });
      }
      const combined: IAutoMovieCombinePhysicalMassProperties.IPart =
        AutoMovieGeometryPhysics.combineMassProperties(aggregated);
      return {
        bone: bone.bone,
        neutral,
        ...combined,
        shapes,
      };
    },
  );
  const totalMass: number = segments.reduce(
    (sum: number, segment: IAutoMoviePhysicalSegment): number =>
      sum + segment.mass,
    0,
  );
  let centerX: number = 0;
  let centerY: number = 0;
  let centerZ: number = 0;
  for (const segment of segments) {
    const local: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
      segment.neutral.rotation,
      segment.centerOfMass,
    );
    centerX += (segment.neutral.position.x + local.x) * segment.mass;
    centerY += (segment.neutral.position.y + local.y) * segment.mass;
    centerZ += (segment.neutral.position.z + local.z) * segment.mass;
  }
  const rawJoints: IAutoMoviePhysicalJoint[] = skeletonBones
    .filter((bone: IAutoMovieBone): boolean => bone.parent !== null)
    .map((bone: IAutoMovieBone): IAutoMoviePhysicalJoint => {
      const parent: IAutoMoviePhysicalSegment = segments.find(
        (segment: IAutoMoviePhysicalSegment): boolean =>
          segment.bone === bone.parent,
      )!;
      const child: IAutoMoviePhysicalSegment = segments.find(
        (segment: IAutoMoviePhysicalSegment): boolean =>
          segment.bone === bone.bone,
      )!;
      const source: IAutoMovieJointAxes =
        bone.axes ??
        AutoMovieGeometryHumanoidJointAxes[bone.bone] ??
        AutoMovieGeometryDefaultJointAxes;
      const x: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(
        source.flexion,
      );
      const y: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(
        source.twist,
      );
      const z: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(x, y);
      const abduction: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(
        source.abduction,
      );
      const basis: IAutoMovieQuaternion =
        AutoMovieGeometryMath.quaternionFromBasis(x, y, z);
      const constraint: IAutoMovieJointConstraint | null =
        AutoMovieGeometryJointRomOperations.readJointRomConstraint(
          bone.bone,
          bone.constraint,
        );
      const axes: IAutoMoviePhysicalJointAxis[] = (
        ["flexion", "twist", "abduction"] as const
      ).flatMap(
        (
          name: "flexion" | "twist" | "abduction",
          index: number,
        ): IAutoMoviePhysicalJointAxis[] => {
          const range: IAutoMovieJointConstraint["flexion"] | undefined =
            constraint?.[name];
          if (constraint !== null && range === null) return [];
          const sign: 1 | -1 =
            name === "abduction" &&
            AutoMovieGeometryVector3.dot(z, abduction) < 0
              ? -1
              : 1;
          const minimum: number = ((range?.min ?? -180) * Math.PI) / 180;
          const maximum: number = ((range?.max ?? 180) * Math.PI) / 180;
          return [
            {
              axis: index === 0 ? "x" : index === 1 ? "y" : "z",
              minimum: sign === 1 ? minimum : -maximum,
              maximum: sign === 1 ? maximum : -minimum,
              coordinateSign: sign,
              sourceDomain: { minimum, maximum },
              channel: `${bone.bone}.${name}`,
              stiffness: 0,
              damping: 0,
              maximumTorque: 0,
            },
          ];
        },
      );
      return {
        id: bone.bone,
        parent: parent.bone,
        child: child.bone,
        parentFrame: {
          position: AutoMovieGeometryQuaternion.rotateVector(
            AutoMovieGeometryQuaternion.inverse(parent.neutral.rotation),
            AutoMovieGeometryVector3.subtract(
              child.neutral.position,
              parent.neutral.position,
            ),
          ),
          rotation: AutoMovieGeometryQuaternion.multiply(
            AutoMovieGeometryQuaternion.multiply(
              AutoMovieGeometryQuaternion.inverse(parent.neutral.rotation),
              child.neutral.rotation,
            ),
            basis,
          ),
        },
        childFrame: { position: { ...zero }, rotation: basis },
        axes,
      };
    });
  const joints: IAutoMoviePhysicalJoint[] = rawJoints.map(
    (joint: IAutoMoviePhysicalJoint): IAutoMoviePhysicalJoint => {
      const child: IAutoMoviePhysicalSegment = segments.find(
        (segment: IAutoMoviePhysicalSegment): boolean =>
          segment.bone === joint.child,
      )!;
      const point: IAutoMovieVector3 = AutoMovieGeometryVector3.add(
        child.neutral.position,
        AutoMovieGeometryQuaternion.rotateVector(
          child.neutral.rotation,
          joint.childFrame.position,
        ),
      );
      const rotation: IAutoMovieQuaternion =
        AutoMovieGeometryQuaternion.multiply(
          child.neutral.rotation,
          joint.childFrame.rotation,
        );
      const descendants: string[] = [joint.child];
      for (const bone of descendants)
        for (const link of rawJoints)
          if (link.parent === bone && !descendants.includes(link.child))
            descendants.push(link.child);
      const load: IAutoMoviePhysicalSegment[] = segments.filter(
        (segment: IAutoMoviePhysicalSegment): boolean =>
          descendants.includes(segment.bone),
      );
      const mass: number = load.reduce(
        (sum: number, segment: IAutoMoviePhysicalSegment): number =>
          sum + segment.mass,
        0,
      );
      const reference: number = load.reduce(
        (sum: number, segment: IAutoMoviePhysicalSegment): number => {
          const displacement: IAutoMovieVector3 =
            AutoMovieGeometryVector3.subtract(
              AutoMovieGeometryVector3.add(
                segment.neutral.position,
                AutoMovieGeometryQuaternion.rotateVector(
                  segment.neutral.rotation,
                  segment.centerOfMass,
                ),
              ),
              point,
            );
          return (
            sum +
            Math.max(segment.inertia.x, segment.inertia.y, segment.inertia.z) +
            segment.mass *
              AutoMovieGeometryVector3.dot(displacement, displacement)
          );
        },
        0,
      );
      return {
        ...joint,
        axes: joint.axes.map(
          (axis: IAutoMoviePhysicalJointAxis): IAutoMoviePhysicalJointAxis => {
            const unit: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
            unit[axis.axis] = 1;
            const direction: IAutoMovieVector3 =
              AutoMovieGeometryQuaternion.rotateVector(rotation, unit);
            const inertia: number = load.reduce(
              (sum: number, segment: IAutoMoviePhysicalSegment): number => {
                const principal: IAutoMovieVector3 =
                  AutoMovieGeometryQuaternion.rotateVector(
                    AutoMovieGeometryQuaternion.inverse(
                      AutoMovieGeometryQuaternion.multiply(
                        segment.neutral.rotation,
                        segment.inertiaRotation,
                      ),
                    ),
                    direction,
                  );
                const displacement: IAutoMovieVector3 =
                  AutoMovieGeometryVector3.subtract(
                    AutoMovieGeometryVector3.add(
                      segment.neutral.position,
                      AutoMovieGeometryQuaternion.rotateVector(
                        segment.neutral.rotation,
                        segment.centerOfMass,
                      ),
                    ),
                    point,
                  );
                return (
                  sum +
                  segment.inertia.x * principal.x ** 2 +
                  segment.inertia.y * principal.y ** 2 +
                  segment.inertia.z * principal.z ** 2 +
                  segment.mass *
                    AutoMovieGeometryVector3.length(
                      AutoMovieGeometryVector3.cross(displacement, direction),
                    ) **
                      2
                );
              },
              0,
            );
            return {
              ...axis,
              stiffness: reference * options.actuator.frequency ** 2,
              damping:
                2 *
                options.actuator.dampingRatio *
                reference *
                options.actuator.frequency,
              maximumTorque: mass * options.actuator.torquePerKg,
              passiveDamping: inertia * options.actuator.passiveRate,
            };
          },
        ),
      };
    },
  );
  return {
    id: model.id,
    mass: totalMass,
    centerOfMass: {
      x: centerX / totalMass,
      y: centerY / totalMass,
      z: centerZ / totalMass,
    },
    segments,
    joints,
    materials: options.materials,
    provenance: options.provenance,
  };
}
