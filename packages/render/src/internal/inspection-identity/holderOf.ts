import type { Object3D } from "three";

import type { IAutoMovieRenderSelectPlacedChecksCustody } from "../../scene/inspection/IAutoMovieRenderSelectPlacedChecksCustody";

/**
 * The nearest declared holder carrying the prop, null when the prop hangs from
 * the scene without one, and undefined when the prop is not displayed beneath
 * the scene.
 */
export function holderOf(
  scene: Object3D,
  custody: IAutoMovieRenderSelectPlacedChecksCustody,
): string | null | undefined {
  const names: Map<Object3D, string> = new Map(
    Object.entries(custody.holders).map(
      ([name, node]: [string, Object3D]): [Object3D, string] => [node, name],
    ),
  );
  for (
    let node: Object3D | null = custody.prop.parent;
    node !== null;
    node = node.parent
  ) {
    const name: string | undefined = names.get(node);
    if (name !== undefined) return name;
    if (node === scene) return null;
  }
  return undefined;
}
