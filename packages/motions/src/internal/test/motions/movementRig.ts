import type {
  IAutoMovieArticulatedRig,
  IAutoMovieEntity,
  IAutoMovieJoint,
  IAutoMovieJointCoupling,
  IAutoMovieJointInterlock,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Small rigs with round dimensions for the movement services' tests. */
export namespace movementRig {
  /** The world's own frame. */
  export const ORIGIN: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };

  /** A hinge free between two angles, degrees. */
  export function revolute(
    axis: IAutoMovieVector3,
    min: number,
    max: number,
    tied: ITied = {},
  ): IAutoMovieJoint {
    return { type: "revolute", axis, limit: { type: "range", min, max }, ...tied };
  }

  /** A slide free between two travels, metres. */
  export function prismatic(
    axis: IAutoMovieVector3,
    min: number,
    max: number,
    tied: ITied = {},
  ): IAutoMovieJoint {
    return { type: "prismatic", axis, limit: { type: "range", min, max }, ...tied };
  }

  /** A shaft that turns without end. */
  export function continuous(axis: IAutoMovieVector3): IAutoMovieJoint {
    return { type: "continuous", axis };
  }

  /** One unturned link. */
  export function bone(
    link: string,
    parent: string | null,
    translation: IAutoMovieVector3,
    joint: IAutoMovieJoint,
  ): IAutoMovieArticulatedRig.IBone<string> {
    return {
      bone: link,
      parent,
      rest: {
        translation,
        rotation: { ...ORIGIN.rotation },
        scale: { x: 1, y: 1, z: 1 },
      },
      joint,
    };
  }

  /** A rig without bodies, sites, slots or effectors. */
  export function entity(
    id: string,
    bones: IAutoMovieArticulatedRig.IBone<string>[],
    rest: Partial<IAutoMovieEntity<string>> = {},
  ): IAutoMovieEntity<string> {
    return {
      id,
      profile: null,
      rig: { id, bones },
      bodies: [],
      sites: [],
      slots: [],
      effectors: [],
      ...rest,
    };
  }

  /** Links that all stand on one fixed `frame`. */
  export function on(
    id: string,
    joints: Readonly<Record<string, IAutoMovieJoint>>,
  ): IAutoMovieEntity<string> {
    return entity(id, [
      bone("frame", null, ORIGIN.position, { type: "fixed" }),
      ...Object.entries(joints).map(([link, joint]) =>
        bone(link, "frame", ORIGIN.position, joint)),
    ]);
  }

  /** A door leaf hinged about `+Y` at its frame, with 110 degrees of swing. */
  export function door(tied: ITied = {}): IAutoMovieEntity<string> {
    return on("door", { leaf: revolute({ x: 0, y: 1, z: 0 }, 0, 110, tied) });
  }

  /**
   * A door whose leaf swings only while its bolt is drawn 18 mm. A quarter turn
   * of the key draws the bolt 20 mm.
   */
  export function lockedDoor(): IAutoMovieEntity<string> {
    return on("lockedDoor", {
      key: revolute({ x: 0, y: 0, z: 1 }, 0, 90),
      bolt: prismatic({ x: -1, y: 0, z: 0 }, 0, 0.02, {
        coupling: {
          type: "table",
          leader: "key",
          points: [
            { leader: 0, follower: 0 },
            { leader: 90, follower: 0.02 },
          ],
        },
      }),
      leaf: revolute({ x: 0, y: 1, z: 0 }, 0, 110, {
        interlock: { by: "bolt", free: { type: "range", min: 0.018, max: 0.02 } },
      }),
    });
  }

  /** What ties a joint to another. */
  export interface ITied {
    /** The joint it follows. */
    coupling?: IAutoMovieJointCoupling;

    /** The joint that frees it. */
    interlock?: IAutoMovieJointInterlock;
  }
}
