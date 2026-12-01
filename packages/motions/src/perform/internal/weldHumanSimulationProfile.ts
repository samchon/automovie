import {
  AutoMovieEngineBoneIndex,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieCombinePhysicalMassProperties,
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * A performer's physical profile as a simulated window solves it: the segments
 * a reference humanoid gives no joint welded into the segment above them.
 *
 * The weld set is the MuJoCo humanoid's (google-deepmind/mujoco,
 * `model/humanoid/humanoid.xml` at 395129bbd3976e9e6163ab5d3c480234f665d55a,
 * Apache-2.0, "Copyright 2021 DeepMind Technologies Limited"): its `hand_right`
 * and `hand_left` bodies carry no joint and ride their lower arms, its `head`
 * carries none and rides the torso, and its feet are leaf bodies with no toes.
 * So each hand with its fingers is welded into its forearm, each foot's toes
 * into the foot, and the neck with the head into the chest (`WELDS`). Each
 * welded segment's colliders and mass are moved into its carrier's frame at the
 * profile's neutral pose, as a MuJoCo body without a joint keeps the pose its
 * model defines relative to its parent, and the combined mass, centre and
 * inertia are the parallel-axis sum (`combinePhysicalMassProperties`). The
 * displayed welded bones keep the kinematic pose's articulation over the solved
 * carrier (`prepareReadHumanSimulatedPose`).
 * Parameter profile: The performer's profile.
 * Returns: A fresh profile with the welds applied, the same total mass, and the
 * bone each of its colliders came from.
 */
export function weldHumanSimulationProfile(
  profile: IAutoMoviePhysicalProfile,
): weldHumanSimulationProfile.IResult {
  // The place of the segment a bone names.
  function place(bone: string): number {
    return profile.segments.findIndex(
      (segment: IAutoMoviePhysicalSegment): boolean => segment.bone === bone,
    );
  }
  const links: readonly ILink[] = profile.joints.map(
    ({ parent, child }: IAutoMoviePhysicalJoint): ILink => ({
      parent: place(parent),
      child: place(child),
    }),
  );
  const roots: readonly number[] = WELDS.map(place).filter(
    (root: number): boolean => root >= 0,
  );

  // The segment above each segment; none for the profile's root.
  const above: (number | undefined)[] = [];
  for (const { parent, child } of links) above[child] ??= parent;
  const rooted: boolean[] = [];
  for (const root of roots) rooted[root] = true;

  // The segment each segment rides: a weld's root and every segment below it
  // ride the root's parent segment, any other its own.
  const carriers: readonly number[] = profile.segments.map(
    (_segment: IAutoMoviePhysicalSegment, i: number): number => {
      for (let at: number = i; ; ) {
        const parent: number | undefined = above[at];
        if (parent === undefined) return i;
        if (rooted[at] === true) return parent;
        at = parent;
      }
    },
  );
  function welded(i: number): boolean {
    return carriers[i] !== i;
  }
  function below(i: number): number[] {
    return [
      i,
      ...links
        .filter(({ parent }: ILink): boolean => parent === i)
        .flatMap(({ child }: ILink): number[] => below(child)),
    ];
  }
  if (!roots.some(welded))
    return {
      profile,
      riders: profile.segments.map(
        ({ shapes }: IAutoMoviePhysicalSegment): readonly number[] =>
          shapes.map((): number => -1),
      ),
    };

  const parts: readonly IWelded[] = profile.segments.flatMap(
    (s: IAutoMoviePhysicalSegment, i: number): IWelded[] =>
      welded(i)
        ? []
        : [
            weld(
              s,
              roots
                .filter(
                  (root: number): boolean => welded(root) && carriers[root] === i,
                )
                .flatMap(below)
                .map(
                  (rider: number): IAutoMoviePhysicalSegment =>
                    profile.segments[rider]!,
                ),
            ),
          ],
  );
  const segments: IAutoMoviePhysicalSegment[] = parts.map(
    ({ segment }: IWelded): IAutoMoviePhysicalSegment => segment,
  );

  // The bone of the segment a bone rides.
  function carrier(bone: string): string {
    const i: number = place(bone);
    return i < 0 ? bone : profile.segments[carriers[i]!]!.bone;
  }
  const exclusions: weldHumanSimulationProfile.Exclusion[] = [];
  for (const pair of profile.collisionExclusions ?? []) {
    const a: string = carrier(pair.a);
    const b: string = carrier(pair.b);
    if (
      a !== b &&
      !exclusions.some(
        (kept: weldHumanSimulationProfile.Exclusion): boolean =>
          (kept.a === a && kept.b === b) || (kept.a === b && kept.b === a),
      )
    )
      exclusions.push({ a, b, reason: pair.reason });
  }
  return {
    riders: parts.map(({ riders }: IWelded): readonly number[] => riders),
    profile: {
      ...profile,
      centerOfMass: AutoMovieEngineVector3.scale(
        segments.reduce(
          (
            sum: IAutoMovieVector3,
            s: IAutoMoviePhysicalSegment,
          ): IAutoMovieVector3 =>
            AutoMovieEngineVector3.add(
              sum,
              AutoMovieEngineVector3.scale(
                AutoMovieEngineVector3.add(
                  s.neutral.position,
                  AutoMovieEngineQuaternion.rotateVector(
                    s.neutral.rotation,
                    s.centerOfMass,
                  ),
                ),
                s.mass,
              ),
            ),
          { x: 0, y: 0, z: 0 },
        ),
        1 / profile.mass,
      ),
      segments,
      joints: profile.joints.filter(
        (_joint: IAutoMoviePhysicalJoint, j: number): boolean => {
          const { child }: ILink = links[j]!;
          return child < 0 || !welded(child);
        },
      ),
      collisionExclusions: exclusions,
      provenance: `${profile.provenance} Hands with their fingers, toes, and neck with head welded at the neutral pose (MuJoCo humanoid.xml).`,
    },
  };
}

/*
 * Companion types of weldHumanSimulationProfile.
 */
export namespace weldHumanSimulationProfile {
  /*
   * A collision exclusion of the solved profile.
   */
  export type Exclusion = NonNullable<
    IAutoMoviePhysicalProfile["collisionExclusions"]
  >[number];

  /*
   * A profile with its welds applied.
   */
  export interface IResult {
    /*
     * The profile.
     */
    profile: IAutoMoviePhysicalProfile;

    /*
     * By its segment, then its collider, the index of the welded bone the
     * collider came from, -1 for the segment's own.
     */
    riders: readonly (readonly number[])[];
  }
}

/*
 * A segment with the segments that ride it welded in. A welded segment's
 * collider takes the id of its bone, a dot and its own id.
 */
function weld(
  s: IAutoMoviePhysicalSegment,
  riders: readonly IAutoMoviePhysicalSegment[],
): IWelded {
  const own: readonly number[] = s.shapes.map((): number => -1);
  if (riders.length === 0) return { segment: s, riders: own };
  const frame: IAutoMovieRigidTransform = s.neutral;
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    frame.rotation,
  );
  const placed: readonly IRider[] = riders.map(
    (segment: IAutoMoviePhysicalSegment): IRider => {
      // The rider's frame in its carrier's frame at the neutral pose.
      const at: IAutoMovieRigidTransform = {
        position: AutoMovieEngineQuaternion.rotateVector(
          inverse,
          AutoMovieEngineVector3.subtract(
            segment.neutral.position,
            frame.position,
          ),
        ),
        rotation: AutoMovieEngineQuaternion.multiply(
          inverse,
          segment.neutral.rotation,
        ),
      };
      return {
        segment,
        index: AutoMovieEngineBoneIndex[segment.bone as AutoMovieHumanoidBone],
        rotation: at.rotation,
        place: preparePlace(at),
      };
    },
  );
  const whole: IAutoMovieCombinePhysicalMassProperties.IPart =
    AutoMovieEnginePhysics.combineMassProperties([
      {
        mass: s.mass,
        centerOfMass: s.centerOfMass,
        inertia: s.inertia,
        inertiaRotation: s.inertiaRotation,
      },
      ...placed.map(
        ({
          segment,
          rotation,
          place,
        }: IRider): IAutoMovieCombinePhysicalMassProperties.IPart => ({
          mass: segment.mass,
          centerOfMass: place(segment.centerOfMass),
          inertia: segment.inertia,
          inertiaRotation: AutoMovieEngineQuaternion.multiply(
            rotation,
            segment.inertiaRotation,
          ),
        }),
      ),
    ]);
  return {
    segment: {
      ...s,
      mass: whole.mass,
      centerOfMass: whole.centerOfMass,
      inertia: whole.inertia,
      inertiaRotation: whole.inertiaRotation,
      shapes: [
        ...s.shapes,
        ...placed.flatMap(
          ({ segment, rotation, place }: IRider): IAutoMoviePhysicalShape[] =>
            segment.shapes.map(
              (shape: IAutoMoviePhysicalShape): IAutoMoviePhysicalShape => ({
                ...shape,
                id: `${segment.bone}.${shape.id}`,
                transform: {
                  position: place(shape.transform.position),
                  rotation: AutoMovieEngineQuaternion.multiply(
                    rotation,
                    shape.transform.rotation,
                  ),
                },
              }),
            ),
        ),
      ],
    },
    riders: [
      ...own,
      ...placed.flatMap(({ segment, index }: IRider): number[] =>
        segment.shapes.map((): number => index),
      ),
    ],
  };
}

/*
 * A point of a frame in the frame it is given in.
 */
function preparePlace(
  at: IAutoMovieRigidTransform,
): (point: IAutoMovieVector3) => IAutoMovieVector3 {
  return (point: IAutoMovieVector3): IAutoMovieVector3 =>
    AutoMovieEngineVector3.add(
      at.position,
      AutoMovieEngineQuaternion.rotateVector(at.rotation, point),
    );
}

/*
 * A joint's two segments by their places, -1 for one the profile has not.
 */
interface ILink {
  /* The segment above it. */
  parent: number;

  /* The segment below it. */
  child: number;
}

/*
 * A segment with what rides it.
 */
interface IWelded {
  /* The segment, its riders welded in. */
  segment: IAutoMoviePhysicalSegment;

  /* By its collider, the welded bone's index, -1 for its own. */
  riders: readonly number[];
}

/*
 * A welded segment in its carrier's frame at the neutral pose.
 */
interface IRider {
  /* The segment. */
  segment: IAutoMoviePhysicalSegment;

  /* Its bone's index. */
  index: number;

  /* Its rotation in the carrier's frame. */
  rotation: IAutoMovieQuaternion;

  /* A point of it in the carrier's frame. */
  place: (point: IAutoMovieVector3) => IAutoMovieVector3;
}

/*
 * The roots of the subtrees welded into their parent segment: the MuJoCo
 * humanoid's jointless `hand_right`, `hand_left` and `head`, and the toes its
 * leaf feet do not have (`model/humanoid/humanoid.xml`
 */
const WELDS: readonly string[] = [
  "leftHand",
  "rightHand",
  "leftToes",
  "rightToes",
  "neck",
];
