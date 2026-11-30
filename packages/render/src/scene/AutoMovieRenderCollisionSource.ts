import type { IAutoMovieSceneCollision } from "@automovie/interface";
import * as THREE from "three";

/**
 * Collision identities that a scene generator attaches to the native objects it
 * actually draws, so the placed-scene collision check reads the same members
 * and segments the frame shows.
 */
export namespace AutoMovieRenderCollisionSource {
  /** Drawn members of one instanced batch. */
  export interface IInstances {
    /** Stable path prefix of the members, such as the formation's identity. */
    readonly id: string;

    /** Generator-owned exclusion group, omitted for independent instances. */
    readonly group?: IAutoMovieSceneCollision.IGroup;

    /** Broad refinement region shared by this batch, such as its chunk. */
    readonly region?: string;

    /** Generator slot of each drawn instance index. */
    readonly slots: readonly number[];
  }

  /** The solver particles a cord tube was drawn through. */
  export interface ICord {
    /** Positive tube radius in object-local metres. */
    readonly radius: number;

    /**
     * Particle coordinates x, y, z in object-local metres, at least two
     * distinct points.
     */
    readonly points: readonly number[];
  }

  /**
   * Record the drawn members of an instanced batch.
   *
   * @param mesh The batch the generator draws.
   * @param source Slot of every instance index and its managed group.
   */
  export function bindInstances(
    mesh: THREE.InstancedMesh,
    source: IInstances,
  ): void {
    mesh.userData[KEY] = { kind: "instances", source };
  }

  /**
   * Record or clear the particles of a drawn cord.
   *
   * @param object The tube mesh drawn for the cord.
   * @param source Its particles and radius, or null for a surface that is not a
   *   cord.
   */
  export function bindCord(object: THREE.Object3D, source: ICord | null): void {
    if (source === null) delete object.userData[KEY];
    else object.userData[KEY] = { kind: "cord", source };
  }

  /**
   * Record the parts of a model built as one rigid assembly, with each part's
   * placement relative to the root at build time.
   *
   * @param root The model root.
   * @param parts Every drawn part object of the model.
   */
  export function bindAssembly(
    root: THREE.Object3D,
    parts: Iterable<THREE.Object3D>,
  ): void {
    root.updateWorldMatrix(true, true);
    const inverse: THREE.Matrix4 = root.matrixWorld.clone().invert();
    const record: IAssemblyPart[] = [];
    for (const part of parts)
      record.push({
        uuid: part.uuid,
        built: inverse.clone().multiply(part.matrixWorld).toArray(),
      });
    root.userData[ASSEMBLY] = record;
  }

  /**
   * Read a rigid assembly whose parts still hold their built placement.
   *
   * @param root A visible object, after the frame's world-matrix update.
   * @returns The assembly's parts, or undefined when none was built or any part
   *   moved relative to the root.
   */
  export function assembly(
    root: THREE.Object3D,
  ): ReadonlySet<THREE.Object3D> | undefined {
    const record: readonly IAssemblyPart[] | undefined =
      root.userData[ASSEMBLY];
    if (record === undefined) return undefined;
    const inverse: THREE.Matrix4 = root.matrixWorld.clone().invert();
    const current: THREE.Matrix4 = new THREE.Matrix4();
    const found: Set<THREE.Object3D> = new Set();
    for (const entry of record) {
      const part: THREE.Object3D | undefined = root.getObjectByProperty(
        "uuid",
        entry.uuid,
      );
      if (part === undefined) return undefined;
      current.multiplyMatrices(inverse, part.matrixWorld);
      for (let i: number = 0; i < 16; ++i)
        if (
          Math.abs(current.elements[i]! - entry.built[i]!) >
          2 ** -20 * Math.max(1, Math.abs(entry.built[i]!))
        )
          return undefined;
      found.add(part);
    }
    return found;
  }

  /**
   * Record the pairs of a jointed body's drawn parts that never collide with
   * each other: the parts of one link, the two links a joint connects and the
   * pairs the body's contact profile declares. Every other pair of its parts,
   * and every pair with another object, is still checked. This is MuJoCo's
   * contact filter (`filterBodyPair`, mujoco `da8449a`,
   * `src/engine/engine_collision_driver.c:514-557`: one body's geoms, a body
   * and its parent, and the model's `<exclude>` pairs) and Bullet's multibody
   * link filter (`btMultiBodyLinkCollider::checkCollideWithOverride`, bullet3
   * `d3afe76`, `btMultiBodyLinkCollider.h:74-131`).
   *
   * The record keeps each part's uuid, plain data that survives Three's JSON
   * clone of userData; a clone's parts carry new uuids, so it reads as no
   * exclusion and every pair of the clone is checked.
   *
   * @param root The body's drawing root.
   * @param pairs Pairs of drawn part objects under the root.
   */
  export function bindExclusions(
    root: THREE.Object3D,
    pairs: Iterable<readonly [THREE.Object3D, THREE.Object3D]>,
  ): void {
    const record: [string, string][] = [];
    for (const [a, b] of pairs) record.push([a.uuid, b.uuid]);
    root.userData[EXCLUSIONS] = record;
  }

  /**
   * Read the never-colliding part pairs recorded on a jointed body's root
   * (`bindExclusions`).
   *
   * @param root A visible object.
   * @returns The recorded pairs whose parts are still under the root, or
   *   undefined when none was recorded.
   */
  export function exclusions(
    root: THREE.Object3D,
  ): readonly (readonly [THREE.Object3D, THREE.Object3D])[] | undefined {
    const record: readonly (readonly [string, string])[] | undefined =
      root.userData[EXCLUSIONS];
    if (record === undefined) return undefined;
    const byUuid: Map<string, THREE.Object3D> = new Map();
    root.traverse((object: THREE.Object3D): void => {
      byUuid.set(object.uuid, object);
    });
    const pairs: [THREE.Object3D, THREE.Object3D][] = [];
    for (const [a, b] of record) {
      const first: THREE.Object3D | undefined = byUuid.get(a);
      const second: THREE.Object3D | undefined = byUuid.get(b);
      if (first !== undefined && second !== undefined)
        pairs.push([first, second]);
    }
    return pairs;
  }

  /**
   * Read the drawn members recorded on an instanced batch.
   *
   * @param mesh A visible instanced mesh.
   * @returns The generator record, or undefined for an anonymous batch.
   */
  export function instances(mesh: THREE.InstancedMesh): IInstances | undefined {
    const record: IRecord | undefined = mesh.userData[KEY];
    return record?.kind === "instances" ? record.source : undefined;
  }

  /**
   * Read the particles recorded on a cord tube.
   *
   * @param object A visible mesh.
   * @returns The cord record, or undefined for any other surface.
   */
  export function cord(object: THREE.Object3D): ICord | undefined {
    const record: IRecord | undefined = object.userData[KEY];
    return record?.kind === "cord" ? record.source : undefined;
  }
}

/*
 * The userData key every generator writes and the collision collector reads.
 */
const KEY: string = "automovieCollisionSource";

/*
 * The userData key of a rigid assembly's record on its root: each part's uuid
 * and built placement relative to the root, plain data that survives Three's
 * JSON clone of userData; a clone's parts carry new uuids, so it reads as no
 * assembly.
 */
const ASSEMBLY: string = "automovieCollisionAssembly";

/*
 * The userData key of a jointed body's never-colliding part pairs on its root,
 * each pair as its parts' uuids (`bindExclusions`).
 */
const EXCLUSIONS: string = "automovieCollisionExclusions";

/*
 * One part of a rigid assembly record: its uuid and built placement.
 */
interface IAssemblyPart {
  /*
   * The part object's uuid.
   */
  readonly uuid: string;

  /*
   * Its placement relative to the root at build time, column-major.
   */
  readonly built: readonly number[];
}

/*
 * This module's own tagged record on a drawn object.
 */
type IRecord = IRecord.IRecordInstances | IRecord.IRecordCord;

/** Named shapes of `IRecord`. */
namespace IRecord {
  export interface IRecordInstances {
    kind: "instances";
    source: AutoMovieRenderCollisionSource.IInstances;
  }

  export interface IRecordCord {
    kind: "cord";
    source: AutoMovieRenderCollisionSource.ICord;
  }
}
