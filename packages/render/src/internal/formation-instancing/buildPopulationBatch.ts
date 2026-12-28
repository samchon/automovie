import type {
  IAutoMovieCompiledFormationLod,
  IAutoMovieCompiledInstancePrototype,
  IAutoMovieCompiledPopulation,
  IAutoMoviePopulationSlot,
} from "@automovie/interface";
import * as THREE from "three";

import { bindCollisionInstances } from "../collision-inspection/bindCollisionInstances";
import type { IOwnedResource } from "../scene-assembly/IOwnedResource";
import type { IFormationTierRepresentation } from "./IFormationTierRepresentation";
import { INSTANCE_PICK_SOURCES } from "./INSTANCE_PICK_SOURCES";
import type { IPopulationBatch } from "./IPopulationBatch";
import { bindFormationTierCycle } from "./bindFormationTierCycle";
import { shareInstancedGeometry } from "./shareInstancedGeometry";

/**
 * Build the meshes of one batch, one for each level of detail over the same
 * members, and hang them hidden in the group.
 *
 * The levels share the buffers of their prototype and those of the members, which
 * stand alike in each of them, so one write moves a member in all. Mirrored
 * members have a mesh that is itself mirrored in x: the renderer turns the front
 * face for it, and every reader that composes its matrix with that of an instance
 * finds the member's own place.
 */
export function buildPopulationBatch(props: {
  readonly root: THREE.Group;
  readonly population: IAutoMovieCompiledPopulation;
  readonly chunk: number;
  readonly prototype: IAutoMovieCompiledInstancePrototype;
  /** Each depth-sorted member has a draw of its own. */
  readonly ordered: boolean;
  readonly mirrored: boolean;
  readonly slots: readonly IAutoMoviePopulationSlot[];
  readonly representations: ReadonlyMap<
    IAutoMovieCompiledFormationLod["tier"],
    IFormationTierRepresentation
  >;
  /** The linear colour of a swatch, read once for each. */
  readonly paint: (swatch: string) => THREE.Color;
  /** The matrix of a member at rest. */
  readonly matrix: (slot: IAutoMoviePopulationSlot) => THREE.Matrix4;
  readonly own: <Resource extends IOwnedResource>(
    resource: Resource,
  ) => Resource;
}): IPopulationBatch["tiers"] {
  const { root, population, prototype, mirrored, slots, own } = props;
  const count: number = slots.length;
  const members: readonly number[] = slots.map(({ slot }): number => slot);
  const traits: readonly string[] = population.variation.traits.map(
    ({ name }): string => name,
  );
  const { layout, blocks } = population;
  // A stated place has a name of its own.
  const explicit: readonly string[] | undefined =
    layout.kind === "explicit" && (blocks?.length ?? 0) === 0
      ? members.map((slot): string => layout.transforms[slot]!.id)
      : undefined;
  const instanced = (
    read: (slot: IAutoMoviePopulationSlot) => number,
  ): THREE.InstancedBufferAttribute =>
    new THREE.InstancedBufferAttribute(Float32Array.from(slots, read), 1);
  const shares: readonly THREE.InstancedBufferAttribute[] = traits.map(
    (name): THREE.InstancedBufferAttribute =>
      instanced(({ traits }): number => traits[name]!),
  );
  let phases: THREE.InstancedBufferAttribute | undefined;
  const batchIdentity: object = {};
  const tiers: IPopulationBatch["tiers"] = new Map();
  let first: THREE.InstancedMesh | undefined;
  for (const { tier, runtimeModel } of prototype.lod) {
    const representation: IFormationTierRepresentation =
      props.representations.get(tier)!;
    const geometry: THREE.BufferGeometry = own(
      shareInstancedGeometry(representation.geometry),
    );
    for (const [index, share] of shares.entries())
      geometry.setAttribute(`automovieTrait${index}`, share);
    if (representation.cycle !== null)
      geometry.setAttribute(
        "automoviePhase",
        (phases ??= instanced(({ motionPhase }): number => motionPhase)),
      );
    const mesh: THREE.InstancedMesh = own(
      new THREE.InstancedMesh(geometry, representation.materials, count),
    );
    mesh.name =
      `${population.id}:${props.chunk}:${prototype.id}:${tier}${mirrored ? ":mirrored" : ""}`;
    if (props.ordered) mesh.name += ":slot-" + members[0]!;
    if (mirrored) mesh.scale.x = -1;
    // The mask paints each instance as the member that it shows.
    mesh.userData.automovieSlots = [...members];
    mesh.userData.automovieTraitNames = [...traits];
    mesh.userData.automoviePrototype = prototype.id;
    // Unique object token per mounted population batch so duplicate population
    // roots in one scene never collide by string name during visibility planning.
    mesh.userData.automoviePopulationBatch = batchIdentity;
    // Placed collision checks read each member as a body of its own.
    bindCollisionInstances(mesh, { id: root.name, slots: [...members] });
    if (representation.cycle === null && representation.parts !== undefined)
      INSTANCE_PICK_SOURCES.set(mesh, {
        root,
        geometry,
        parts: representation.parts,
        ...(explicit && { explicit }),
        tier,
        runtimeModel,
        prototype: prototype.id,
      });
    bindFormationTierCycle(mesh, representation);
    if (first === undefined) {
      for (const [index, slot] of slots.entries()) {
        mesh.setMatrixAt(index, props.matrix(slot));
        mesh.setColorAt(index, props.paint(slot.palette));
      }
      const matrices: THREE.InstancedBufferAttribute = mesh.instanceMatrix;
      // Three's first bufferData consumes the whole array without removing
      // pending ranges. Later bufferSubData calls remove their own ranges.
      matrices.onUpload((): void => matrices.clearUpdateRanges());
      matrices.needsUpdate = true;
      mesh.instanceColor!.needsUpdate = true;
      first = mesh;
    } else {
      mesh.instanceMatrix = first.instanceMatrix;
      mesh.instanceColor = first.instanceColor;
    }
    // The chunk is culled as a whole.
    mesh.frustumCulled = false;
    mesh.visible = false;
    root.add(mesh);
    tiers.set(tier, mesh);
  }
  return tiers;
}
