import type * as THREE from "three";

/**
 * An object that draws what a mesh draws at this moment, with another material
 * and, as `points`, with a point for each vertex.
 *
 * It reads everything else from the mesh itself, its bones and morph weights,
 * its instances and its world matrix, and changes nothing of it, so the mesh
 * keeps its place in its own scene.
 *
 * @param copies The instances to draw, where the mesh is instanced.
 */
export function standInForMesh(
  mesh: THREE.Mesh,
  material: THREE.Material | THREE.Material[],
  props: { readonly points: boolean; readonly copies: number },
): THREE.Object3D {
  return Object.create(mesh, {
    isMesh: { value: !props.points },
    isPoints: { value: props.points },
    material: { value: material },
    frustumCulled: { value: false },
    children: { value: [] },
    count: { value: props.copies },
    // A batched mesh lists here what it draws, by its own fields.
    onBeforeRender: {
      value: (...draw: Parameters<THREE.Object3D["onBeforeRender"]>): void =>
        mesh.onBeforeRender(...draw),
    },
  }) as THREE.Object3D;
}
