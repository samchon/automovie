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
import type { IPopulationBatch } from "./IPopulationBatch";
import { INSTANCE_PICK_SOURCES } from "./INSTANCE_PICK_SOURCES";
import { bindFormationTierCycle } from "./bindFormationTierCycle";
import { shareInstancedGeometry } from "./shareInstancedGeometry";

/**
 * Build the meshes of one batch, one for each level of detail over the same
 * members, and hang them hidden in the group.
 *
 * The levels share the buffers of their prototype and no instance data, so an
 * edit of one level reaches no other. Mirrored members have a mesh that is itself
 * mirrored in x: the renderer turns the front face for it, and every reader that
 * composes its matrix with that of an instance finds the member's own place.
 */
export function buildPopulationBatch(props: {
  readonly root: THREE.Group;
  readonly population: IAutoMovieCompiledPopulation;
  readonly chunk: number;
  readonly prototype: IAutoMovieCompiledInstancePrototype;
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
  readonly own: <Resource extends IOwnedResource>(resource: Resource) => Resource;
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
  const tiers: IPopulationBatch["tiers"] = new Map();
  let first: THREE.InstancedMesh | undefined;
  for (const { tier, runtimeModel } of prototype.lod) {
    const representation: IFormationTierRepresentation =
      props.representations.get(tier)!;
    const geometry: THREE.BufferGeometry = own(
      shareInstancedGeometry(representation.geometry),
    );
    for (const [index, name] of traits.entries())
      geometry.setAttribute(
        `automovieTrait${index}`,
        new THREE.InstancedBufferAttribute(
          Float32Array.from(slots, (slot): number => slot.traits[name]!),
          1,
        ),
      );
    if (representation.cycle !== null)
      geometry.setAttribute(
        "automoviePhase",
        new THREE.InstancedBufferAttribute(
          Float32Array.from(slots, (slot): number => slot.motionPhase),
          1,
        ),
      );
    const mesh: THREE.InstancedMesh = own(
      new THREE.InstancedMesh(geometry, representation.materials, count),
    );
    mesh.name = `${population.id}:${props.chunk}:${prototype.id}:${tier}${mirrored ? ":mirrored" : ""}`;
    if (mirrored) mesh.scale.x = -1;
    // The mask paints each instance as the member that it shows.
    mesh.userData.automovieSlots = [...members];
    mesh.userData.automovieTraitNames = [...traits];
    mesh.userData.automoviePrototype = prototype.id;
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
      first = mesh;
    } else {
      mesh.instanceMatrix.array.set(first.instanceMatrix.array);
      mesh.instanceColor = new THREE.InstancedBufferAttribute(
        first.instanceColor!.array.slice(),
        3,
      );
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor!.needsUpdate = true;
    // The chunk is culled as a whole.
    mesh.frustumCulled = false;
    mesh.visible = false;
    root.add(mesh);
    tiers.set(tier, mesh);
  }
  return tiers;
}
