import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalJointAxis,
  IAutoMoviePhysicalSegment,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
  IAutoMoviePhysicalProfile as P,
} from "@automovie/interface";

/** A species-neutral assembly of primitives on four supports. */
export namespace PhysicalModelFixtures {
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
