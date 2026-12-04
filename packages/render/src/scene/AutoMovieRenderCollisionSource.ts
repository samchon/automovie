import type { IAutoMovieSceneCollision } from "@automovie/interface";
import * as THREE from "three";

import { AutoMovieRenderThreeKind } from "./AutoMovieRenderThreeKind";
import { readAssemblyContacts } from "../internal/collision-inspection/readAssemblyContacts";
import { readCollisionTopology } from "../internal/collision-inspection/readCollisionTopology";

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
    readCollisionTopology.bindGeometry(mesh.geometry);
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
    const built: IAssemblyBuilt["parts"][number][] = [];
    const members: IBoundAssemblyPart[] = [];
    for (const part of parts) {
      if (AutoMovieRenderThreeKind.isMesh(part))
        readCollisionTopology.bindGeometry(part.geometry);
      const placement: THREE.Matrix4 = inverse.clone().multiply(
        part.matrixWorld,
      );
      const entry: IAssemblyPart = {
        uuid: part.uuid,
        built: placement.toArray(),
      };
      record.push(entry);
      built.push({ part, built: placement });
      members.push({ entry, part, inverseBuilt: placement.clone().invert() });
    }
    Object.defineProperty(record, ASSEMBLY_CONTACTS, {
      value: built.length > 1
        ? readAssemblyContacts({ record, parts: built })
        : new Set<string>(),
    });
    root.userData[ASSEMBLY] = record;
    ASSEMBLY_BINDINGS.set(root, { record, members });
  }

  /**
   * Read the built contact pairs after `assemblyGroups` admits this root.
   *
   * @param root A model whose built members are still under it.
   * @returns Touching pairs by ordered part UUID, joined with `|`.
   */
  export function assemblyContacts(
    root: THREE.Object3D,
  ): ReadonlySet<string> | undefined {
    const record: IAssemblyRecord | undefined = root.userData[ASSEMBLY];
    if (record === undefined) return undefined;
    const contacts: ReadonlySet<string> | undefined = record[ASSEMBLY_CONTACTS];
    if (contacts !== undefined) return contacts;
    const built: IAssemblyBuilt | undefined = assemblyBuilt(root);
    return built === undefined ? undefined : readAssemblyContacts(built);
  }

  /**
   * Read a rigid assembly whose parts all moved together since it was built, or
   * none moved.
   *
   * @param root A visible object, after the frame's world-matrix update.
   * @returns The assembly's parts, or undefined when none was built, a part is
   *   missing or two parts moved relative to each other (`assemblyGroups`).
   */
  export function assembly(
    root: THREE.Object3D,
  ): ReadonlySet<THREE.Object3D> | undefined {
    const groups: readonly ReadonlySet<THREE.Object3D>[] | undefined =
      assemblyGroups(root);
    return groups?.length === 1 ? groups[0] : undefined;
  }

  /**
   * Read a built assembly's parts grouped by the rigid motion each has made,
   * relative to the root, since it was built. Parts moved by one transform (all
   * of them when none moved) keep their built relation to each other and are
   * one rigid group, as an articulated boat's hull, cockpit, mast and fittings
   * stay one while its boom and rudder turn. This is MuJoCo's weld: bodies no
   * joint separates are one body whose geoms never collide with each other
   * (`body_weldid` in `filterBodyPair`, mujoco `da8449a`,
   * `src/engine/engine_collision_driver.c:517-523`). A part that moved alone is
   * a group of its own.
   *
   * @param root A visible object, after the frame's world-matrix update.
   * @returns The groups in the order of their first part as built, or undefined
   *   when none was built or a part is no longer under the root (a clone's
   *   parts carry new uuids).
   */
  export function assemblyGroups(
    root: THREE.Object3D,
  ): readonly ReadonlySet<THREE.Object3D>[] | undefined {
    const record: readonly IAssemblyPart[] | undefined =
      root.userData[ASSEMBLY];
    if (record === undefined) return undefined;
    const bound: readonly IBoundAssemblyPart[] | undefined =
      readBoundAssemblyParts(root, record);
    const byUuid: ReadonlyMap<string, THREE.Object3D> | undefined =
      bound === undefined ? assemblyPartsByUuid(root) : undefined;
    const inverse: THREE.Matrix4 = root.matrixWorld.clone().invert();
    const current: THREE.Matrix4 = new THREE.Matrix4();
    const fallbackBuilt: THREE.Matrix4 | undefined =
      bound === undefined ? new THREE.Matrix4() : undefined;
    const motion: THREE.Matrix4 = new THREE.Matrix4();
    const groups: IAssemblyGroup[] = [];
    for (let i: number = 0; i < record.length; ++i) {
      const entry: IAssemblyPart = record[i]!;
      const member: IBoundAssemblyPart | undefined = bound?.[i];
      const part: THREE.Object3D | undefined =
        member?.part ?? byUuid?.get(entry.uuid);
      if (part === undefined) return undefined;
      current.multiplyMatrices(inverse, part.matrixWorld);
      motion.multiplyMatrices(
        current,
        member?.inverseBuilt ?? fallbackBuilt!.fromArray(entry.built).invert(),
      );
      const moved: readonly number[] = motion.elements;
      let group: IAssemblyGroup | undefined = groups.find(
        (g: IAssemblyGroup): boolean =>
          g.motion.every(
            (value: number, i: number): boolean =>
              Math.abs(value - moved[i]!) <=
              2 ** -20 * Math.max(1, Math.abs(value), Math.abs(moved[i]!)),
          ),
      );
      if (group === undefined)
        groups.push((group = { motion: [...moved], parts: new Set() }));
      group.parts.add(part);
    }
    return groups.map(
      (g: IAssemblyGroup): ReadonlySet<THREE.Object3D> => g.parts,
    );
  }

  /**
   * Read a built assembly's parts with each one's placement relative to the
   * root as built, whatever the parts have done since.
   *
   * @param root A model root.
   * @returns The record (its identity changes only when the model is bound
   *   again) and each part with its built placement, or undefined when none was
   *   built or a part is no longer under the root.
   */
  export function assemblyBuilt(
    root: THREE.Object3D,
  ): IAssemblyBuilt | undefined {
    const record: readonly IAssemblyPart[] | undefined =
      root.userData[ASSEMBLY];
    if (record === undefined) return undefined;
    const bound: readonly IBoundAssemblyPart[] | undefined =
      readBoundAssemblyParts(root, record);
    const byUuid: ReadonlyMap<string, THREE.Object3D> | undefined =
      bound === undefined ? assemblyPartsByUuid(root) : undefined;
    const parts: IAssemblyBuilt["parts"][number][] = [];
    for (let i: number = 0; i < record.length; ++i) {
      const entry: IAssemblyPart = record[i]!;
      const part: THREE.Object3D | undefined =
        bound?.[i]?.part ?? byUuid?.get(entry.uuid);
      if (part === undefined) return undefined;
      parts.push({ part, built: new THREE.Matrix4().fromArray(entry.built) });
    }
    return { record, parts };
  }

  /** A built assembly's parts at their built placements. */
  export interface IAssemblyBuilt {
    /** The assembly's binding record. */
    readonly record: object;

    /** Each part and its placement relative to the root as built. */
    readonly parts: readonly {
      readonly part: THREE.Object3D;
      readonly built: THREE.Matrix4;
    }[];
  }

  /** A jointed body's own drawn parts, as the placed-scene check reads them. */
  export interface IJointedBody {
    /** Every drawn part of the body. */
    readonly parts: readonly THREE.Object3D[];

    /**
     * Pairs of its parts that never collide with each other: the parts of one
     * link, the two links a joint connects and the pairs the body's contact
     * profile declares.
     */
    readonly exclusions: readonly (readonly [THREE.Object3D, THREE.Object3D])[];

    /**
     * How far, metres, two other parts of the body may pass into each other and
     * still rest in contact, as soft tissue presses; deeper is an error. Zero
     * for a body with no give.
     */
    readonly give: number;
  }

  /**
   * Record a jointed body's own drawn parts. The placed-scene check never
   * compares a pair of `exclusions`, and grades every other pair of the body's
   * parts within `give` as a contact rather than an error. Every pair with
   * another object is checked as before. The exclusion is MuJoCo's contact
   * filter (`filterBodyPair`, mujoco `da8449a`,
   * `src/engine/engine_collision_driver.c:514-557`: one body's geoms, a body
   * and its parent, and the model's `<exclude>` pairs) and Bullet's multibody
   * link filter (`btMultiBodyLinkCollider::checkCollideWithOverride`, bullet3
   * `d3afe76`, `btMultiBodyLinkCollider.h:74-131`).
   *
   * The record keeps each part's uuid, plain data that survives Three's JSON
   * clone of userData; a clone's parts carry new uuids, so it reads as no
   * jointed body and every pair of the clone is checked in full.
   *
   * @param root The body's drawing root.
   * @param body Its parts, their never-colliding pairs and their give.
   */
  export function bindJointedBody(
    root: THREE.Object3D,
    body: IJointedBody,
  ): void {
    const index: Map<THREE.Object3D, number> = new Map(
      body.parts.map(
        (part: THREE.Object3D, i: number): [THREE.Object3D, number] => [
          part,
          i,
        ],
      ),
    );
    const record: IJointedRecord = {
      parts: body.parts.map((part: THREE.Object3D): string => part.uuid),
      exclusions: body.exclusions.map(
        ([a, b]: readonly [THREE.Object3D, THREE.Object3D]): [
          number,
          number,
        ] => {
          const i: number | undefined = index.get(a);
          const j: number | undefined = index.get(b);
          if (i === undefined || j === undefined)
            throw new Error(
              "A jointed body's excluded pair names a part it does not list",
            );
          return [i, j];
        },
      ),
      give: body.give,
    };
    for (const part of body.parts)
      if (AutoMovieRenderThreeKind.isMesh(part))
        readCollisionTopology.bindGeometry(part.geometry);
    root.userData[JOINTED] = record;
  }

  /**
   * Read the jointed body recorded on a root (`bindJointedBody`).
   *
   * @param root A visible object.
   * @returns The body's parts still under the root, the excluded pairs of those
   *   parts and the give, or undefined when none was recorded or none of its
   *   parts is under the root.
   */
  export function jointedBody(root: THREE.Object3D): IJointedBody | undefined {
    const record: IJointedRecord | undefined = root.userData[JOINTED];
    if (record === undefined) return undefined;
    const byUuid: Map<string, THREE.Object3D> = new Map();
    root.traverse((object: THREE.Object3D): void => {
      byUuid.set(object.uuid, object);
    });
    const found: (THREE.Object3D | undefined)[] = record.parts.map(
      (uuid: string): THREE.Object3D | undefined => byUuid.get(uuid),
    );
    const parts: THREE.Object3D[] = found.filter(
      (part: THREE.Object3D | undefined): part is THREE.Object3D =>
        part !== undefined,
    );
    if (parts.length === 0) return undefined;
    const exclusions: [THREE.Object3D, THREE.Object3D][] = [];
    for (const [i, j] of record.exclusions) {
      const first: THREE.Object3D | undefined = found[i];
      const second: THREE.Object3D | undefined = found[j];
      if (first !== undefined && second !== undefined)
        exclusions.push([first, second]);
    }
    return { parts, exclusions, give: record.give };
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

/* The binding belongs to the native root and stays out of its JSON record. */
const ASSEMBLY_BINDINGS: WeakMap<THREE.Object3D, IAssemblyBinding> = new WeakMap();

interface IAssemblyBinding {
  readonly record: readonly IAssemblyPart[];
  readonly members: readonly IBoundAssemblyPart[];
}

interface IBoundAssemblyPart {
  readonly entry: IAssemblyPart;
  readonly part: THREE.Object3D;
  readonly inverseBuilt: THREE.Matrix4;
}

/** Read bound members if each still identifies the recorded part under this root. */
function readBoundAssemblyParts(
  root: THREE.Object3D,
  record: readonly IAssemblyPart[],
): readonly IBoundAssemblyPart[] | undefined {
  const binding: IAssemblyBinding | undefined = ASSEMBLY_BINDINGS.get(root);
  if (binding?.record !== record || binding.members.length !== record.length)
    return undefined;
  for (let i: number = 0; i < record.length; ++i) {
    const { entry, part }: IBoundAssemblyPart = binding.members[i]!;
    if (entry !== record[i] || entry.uuid !== part.uuid) return undefined;
    let ancestor: THREE.Object3D | null = part;
    while (ancestor !== root) {
      if (ancestor === null) return undefined;
      ancestor = ancestor.parent;
    }
  }
  return binding.members;
}

/** Resolve members by UUID for a restored record or a changed hierarchy. */
function assemblyPartsByUuid(
  root: THREE.Object3D,
): ReadonlyMap<string, THREE.Object3D> {
  const byUuid: Map<string, THREE.Object3D> = new Map();
  root.traverse((object: THREE.Object3D): void => {
    byUuid.set(object.uuid, object);
  });
  return byUuid;
}

/* Built contact pairs. JSON keeps the built placements. */
const ASSEMBLY_CONTACTS: unique symbol = Symbol("automovieAssemblyContacts");

interface IAssemblyRecord extends ReadonlyArray<IAssemblyPart> {
  readonly [ASSEMBLY_CONTACTS]?: ReadonlySet<string>;
}

/*
 * The userData key of a jointed body's record on its root
 * (`bindJointedBody`).
 */
const JOINTED: string = "automovieCollisionJointedBody";

/*
 * A jointed body's record: its parts' uuids, its excluded pairs as indices into
 * them and its give, metres.
 */
interface IJointedRecord {
  readonly parts: readonly string[];
  readonly exclusions: readonly (readonly [number, number])[];
  readonly give: number;
}

/*
 * The parts of an assembly that made one rigid motion since build, and that
 * motion, column-major.
 */
interface IAssemblyGroup {
  readonly motion: readonly number[];
  readonly parts: Set<THREE.Object3D>;
}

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
