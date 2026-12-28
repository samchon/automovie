import * as THREE from "three";

import type { ICollisionTriangleSurface } from "../collision-inspection/ICollisionTriangleSurface";
import { buildTriangleHierarchy } from "../collision-inspection/buildTriangleHierarchy";
import type { IDrawnParts } from "./IDrawnParts";
import type { IMaterialSlot } from "./IMaterialSlot";

/**
 * Combine the rest triangles, painted attributes and distinct material slots of the drawn
 * meshes that a loose part stands for. Only projection and material grouping
 * request a spatial hierarchy. Direct corner reads need none.
 *
 * @param meshes The drawn meshes. `toBody` turns the axes of one into those in which the
 *   rest points stand.
 */
export function prepareDrawnParts(
  meshes: readonly { readonly mesh: THREE.Mesh; readonly toBody: THREE.Matrix4 }[],
): IDrawnParts {
  const sizes: Map<string, number> = new Map();
  const spans: {
    readonly first: number;
    readonly attributes: THREE.BufferGeometry["attributes"];
  }[] = [];
  const owners: number[] = [];
  const values: THREE.Vector3[] = [];
  const corners: number[] = [];
  const slots: IMaterialSlot[] = [];
  const slotByMaterial: Map<THREE.Material, number> = new Map();
  const triangleSlots: number[] = [];

  function registerSlot(
    mesh: THREE.Mesh,
    index: number,
  ): number {
    const material: THREE.Material | undefined = Array.isArray(mesh.material)
      ? (mesh.material[index] ?? mesh.material[0])
      : mesh.material;
    if (material === undefined) return 0;
    const existing: number | undefined = slotByMaterial.get(material);
    if (existing !== undefined) return existing;
    const assigned: number = slots.length;
    slotByMaterial.set(material, assigned);
    slots.push({ mesh, index });
    return assigned;
  }

  for (const { mesh, toBody } of meshes) {
    const { attributes, index, groups }: THREE.BufferGeometry = mesh.geometry;
    const first: number = values.length;
    const vertices: number = attributes.position?.count ?? 0;
    const count: number = index?.count ?? vertices;
    const defaultSlot: number = registerSlot(mesh, 0);
    const hasGroups: boolean = Array.isArray(mesh.material) && groups.length > 0;
    const sortedGroups: { readonly start: number; readonly end: number; readonly slot: number }[] =
      hasGroups
        ? groups
            .map((group: THREE.GeometryGroup) => ({
              start: group.start,
              end: group.start + group.count,
              slot: registerSlot(mesh, group.materialIndex ?? 0),
            }))
            .sort((a, b): number => a.start - b.start)
        : [];

    for (let vertex: number = 0; vertex < vertices; ++vertex) {
      owners.push(spans.length);
      values.push(
        mesh.getVertexPosition(vertex, new THREE.Vector3()).applyMatrix4(toBody),
      );
    }
    const triangleCount: number = Math.floor(count / 3);
    let groupCursor: number = 0;
    for (let t: number = 0; t < triangleCount; ++t) {
      const at: number = 3 * t;
      corners.push(
        first + (index?.getX(at) ?? at),
        first + (index?.getX(at + 1) ?? at + 1),
        first + (index?.getX(at + 2) ?? at + 2),
      );
      if (hasGroups) {
        while (
          groupCursor < sortedGroups.length &&
          sortedGroups[groupCursor]!.end <= at
        )
          ++groupCursor;
        const current = sortedGroups[groupCursor];
        triangleSlots.push(
          current !== undefined && at >= current.start && at < current.end
            ? current.slot
            : defaultSlot,
        );
      } else {
        triangleSlots.push(defaultSlot);
      }
    }
    for (const [name, { itemSize }] of Object.entries(attributes))
      if (PAINTED.test(name) && !sizes.has(name)) sizes.set(name, itemSize);
    spans.push({ first, attributes });
  }

  const triangles: Uint32Array = Uint32Array.from(corners);
  const surface: ICollisionTriangleSurface = { values, triangles };
  let hierarchy: ReturnType<typeof buildTriangleHierarchy> | undefined;

  return {
    surface,
    get hierarchy(): ReturnType<typeof buildTriangleHierarchy> | null {
      if (triangles.length < 3) return null;
      hierarchy ??= buildTriangleHierarchy(surface);
      return hierarchy;
    },
    slots,
    triangleSlots: Uint32Array.from(triangleSlots),
    sizes,
    readAttribute: (name: string, vertex: number, part: number): number => {
      const { first, attributes }: (typeof spans)[number] = spans[owners[vertex]!]!;
      return attributes[name]?.getComponent(vertex - first, part) ?? (name === "color" ? 1 : 0);
    },
  };
}

/** Texture coordinates and colours, which belong to the matter and move with it. */
const PAINTED: RegExp = /^(uv\d*|color)$/;
