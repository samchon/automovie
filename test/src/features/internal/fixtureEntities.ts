import type {
  IAutoMovieArticulatedRig,
  IAutoMovieEntity,
  IAutoMovieJoint,
  IAutoMovieLinkBody,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Synthetic fixture and prop entities for the fixture and prop laws' unit
 * cases: an escalator, a swing frame, an elevator and a hinged door, with round
 * dimensions so each closed form is computed by hand.
 */
export namespace fixtureEntities {
  /** The escalator's inclination, degrees. */
  export const INCLINE: number = 30;

  /** The escalator's straight inclined run, metres. */
  export const RUN: number = 8;

  /** The escalator's level run at each landing, metres. */
  export const FLAT: number = 1.2;

  /**
   * An escalator's band path: level, straight up the incline, level, then a
   * return run straight back below; and its entity, whose `flight` link slides
   * along the incline.
   *
   * @returns The entity and the closed path.
   */
  export function escalator(): {
    entity: IAutoMovieEntity<"frame" | "flight">;
    path: IAutoMovieVector3[];
  } {
    const angle: number = (INCLINE / 180) * Math.PI;
    const up: IAutoMovieVector3 = {
      x: 0,
      y: Math.sin(angle),
      z: Math.cos(angle),
    };
    const top: IAutoMovieVector3 = {
      x: 0,
      y: RUN * up.y,
      z: FLAT + RUN * up.z,
    };
    return {
      entity: entity("escalator", [
        { bone: "frame", parent: null, rest: at(0, 0, 0), joint: FIXED },
        {
          bone: "flight",
          parent: "frame",
          rest: at(0, 0, FLAT),
          joint: {
            type: "prismatic",
            axis: up,
            limit: { type: "range", min: -Infinity, max: Infinity },
          },
        },
      ]),
      path: [
        { x: 0, y: 0, z: 0 },
        { x: 0, y: 0, z: FLAT },
        top,
        { x: 0, y: top.y, z: top.z + FLAT },
        { x: 0, y: top.y - 0.5, z: top.z + FLAT },
        { x: 0, y: -0.5, z: 0 },
      ],
    };
  }

  /** A swing frame whose seat hangs on a revolute `hanger` about `+X`. */
  export function swing(): IAutoMovieEntity<"frame" | "hanger"> {
    return entity("swing", [
      { bone: "frame", parent: null, rest: at(0, 0, 0), joint: FIXED },
      {
        bone: "hanger",
        parent: "frame",
        rest: at(0, 2.4, 0),
        joint: {
          type: "revolute",
          axis: { x: -1, y: 0, z: 0 },
          limit: { type: "range", min: -90, max: 90 },
        },
      },
    ]);
  }

  /** A turntable with a continuous spindle about `+Y`. */
  export function turntable(): IAutoMovieEntity<"frame" | "spindle"> {
    return entity("turntable", [
      { bone: "frame", parent: null, rest: at(0, 0, 0), joint: FIXED },
      {
        bone: "spindle",
        parent: "frame",
        rest: at(0, 0, 0),
        joint: { type: "continuous", axis: { x: 0, y: 1, z: 0 } },
      },
    ]);
  }

  /** An elevator whose car slides along `+Y` and whose two doors slide apart. */
  export function elevator(): IAutoMovieEntity<
    "shaft" | "car" | "left" | "right"
  > {
    const door: (axis: number) => IAutoMovieJoint = (
      axis: number,
    ): IAutoMovieJoint => ({
      type: "prismatic",
      axis: { x: axis, y: 0, z: 0 },
      limit: { type: "range", min: 0, max: 0.6 },
    });
    return entity("elevator", [
      { bone: "shaft", parent: null, rest: at(0, 0, 0), joint: FIXED },
      {
        bone: "car",
        parent: "shaft",
        rest: at(0, 0, 0),
        joint: {
          type: "prismatic",
          axis: { x: 0, y: 1, z: 0 },
          limit: { type: "range", min: 0, max: 30 },
        },
      },
      { bone: "left", parent: "car", rest: at(0.3, 0, 0.7), joint: door(1) },
      { bone: "right", parent: "car", rest: at(-0.3, 0, 0.7), joint: door(-1) },
    ]);
  }

  /** The door leaf's width, metres. */
  export const LEAF: number = 0.9;

  /**
   * A door hinged about `+Y` at the frame's origin, its leaf's collider a box
   * centred half the leaf's width along the leaf's `+X`.
   *
   * @returns The entity.
   */
  export function door(): IAutoMovieEntity<"frame" | "leaf"> {
    const shape: IAutoMovieLinkBody<"leaf"> = {
      link: "leaf",
      body: { mass: 30, centerOfMass: { x: LEAF / 2, y: 1, z: 0 } },
      shapes: [
        {
          id: "panel",
          material: "wood",
          kind: "box",
          transform: {
            position: { x: LEAF / 2, y: 1, z: 0 },
            rotation: IDENTITY,
          },
          halfExtents: { x: LEAF / 2, y: 1, z: 0.02 },
        },
      ],
      parts: [],
    };
    return {
      ...entity("door", [
        { bone: "frame", parent: null, rest: at(0, 0, 0), joint: FIXED },
        {
          bone: "leaf",
          parent: "frame",
          rest: at(0, 0, 0),
          joint: {
            type: "revolute",
            axis: { x: 0, y: 1, z: 0 },
            limit: { type: "range", min: 0, max: 110 },
          },
        },
      ]),
      bodies: [shape],
    };
  }

  /**
   * A locked door: its key cylinder turns a bolt by a table (90 degrees of key
   * retracts the bolt 0.02 m), and the bolt interlocks the leaf, which swings
   * only while the bolt is retracted at least 0.018 m.
   *
   * @returns The entity.
   */
  export function lockedDoor(): IAutoMovieEntity<
    "frame" | "leaf" | "key" | "bolt"
  > {
    return entity("lockedDoor", [
      { bone: "frame", parent: null, rest: at(0, 0, 0), joint: FIXED },
      {
        bone: "key",
        parent: "frame",
        rest: at(0.8, 1, 0),
        joint: {
          type: "revolute",
          axis: { x: 0, y: 0, z: 1 },
          limit: { type: "range", min: 0, max: 90 },
        },
      },
      {
        bone: "bolt",
        parent: "frame",
        rest: at(0.85, 1, 0),
        joint: {
          type: "prismatic",
          axis: { x: -1, y: 0, z: 0 },
          limit: { type: "range", min: 0, max: 0.02 },
          coupling: {
            type: "table",
            leader: "key",
            points: [
              { leader: 0, follower: 0 },
              { leader: 90, follower: 0.02 },
            ],
          },
        },
      },
      {
        bone: "leaf",
        parent: "frame",
        rest: at(0, 0, 0),
        joint: {
          type: "revolute",
          axis: { x: 0, y: 1, z: 0 },
          limit: { type: "range", min: 0, max: 110 },
          interlock: {
            by: "bolt",
            free: { type: "range", min: 0.018, max: 0.02 },
          },
        },
      },
    ]);
  }

  /** The identity placement. */
  export const ORIGIN: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
}

/* The identity rotation. */
const IDENTITY: IAutoMovieRigidTransform["rotation"] = {
  x: 0,
  y: 0,
  z: 0,
  w: 1,
};

/* A rigid weld. */
const FIXED: IAutoMovieJoint = { type: "fixed" };

/* A rest transform at a point, unrotated. */
function at(x: number, y: number, z: number): IAutoMovieTransform {
  return {
    translation: { x, y, z },
    rotation: { ...IDENTITY },
    scale: { x: 1, y: 1, z: 1 },
  };
}

/* An entity of a rig alone, with no bodies, sites, slots or effectors. */
function entity<Link extends string>(
  id: string,
  bones: IAutoMovieArticulatedRig.IBone<Link>[],
): IAutoMovieEntity<Link> {
  return {
    id,
    profile: null,
    rig: { id, bones },
    bodies: [],
    sites: [],
    slots: [],
    effectors: [],
  };
}
