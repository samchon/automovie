import type * as THREE from "three";

import { samePlainValue } from "../scene-assembly/samePlainValue";
import type { IBuildSurfaceGraphicKeyProps } from "./IBuildSurfaceGraphicKeyProps";
import type { ISurfaceGraphicSheet } from "./ISurfaceGraphicSheet";

type Graphic = IBuildSurfaceGraphicKeyProps["graphic"];

interface ILayer {
  readonly nodes: THREE.Object3D[];
  sheets: ISurfaceGraphicSheet[];
  group: THREE.Group;
  shared: boolean;
}

/**
 * Keys of one mounted track share a carrier, relief, fonts and textures.
 * Only one key can show at once. Move its shared drawing and depth seals
 * together, keeping one owner for every material and geometry.
 */
export function prepareSharedGraphicLayers() {
  const prepared = new Map<string, {
    readonly layer: Graphic["layers"][number];
    readonly emission: Graphic["emission"];
    readonly drawing: ILayer;
  }>();
  const byKey = new Map<THREE.Group, ILayer[]>();
  // A fresh group contains plain faces, carried faces, plain seals, then
  // carried seals. All seals have one renderOrder, regardless of layer.
  const order = new WeakMap<THREE.Object3D, number>();
  function rank(node: THREE.Object3D): number {
    return order.get(node) ?? node.renderOrder;
  }
  function attach(group: THREE.Group, layer: ILayer): void {
    const list = byKey.get(group);
    if (list) list.push(layer);
    else byKey.set(group, [layer]);
  }
  function address(graphic: Graphic, index: number): string {
    // The index controls colour order and the layer count controls seal order.
    return JSON.stringify(
      [index, graphic.layers.length, graphic.emission, graphic.layers[index]],
      (_key: string, value: unknown): unknown => {
        if (value === null || typeof value !== "object" || Array.isArray(value))
          return value;
        const record = value as Record<string, unknown>;
        return Object.fromEntries(
          Object.keys(record).sort().map(
            (key: string): [string, unknown] => [key, record[key]],
          ),
        );
      },
    );
  }
  return {
    order(node: THREE.Object3D, position: number): void {
      order.set(node, position);
    },
    reuse(graphic: Graphic, index: number, group: THREE.Group): boolean {
      const found = prepared.get(address(graphic, index));
      if (!found || !samePlainValue(found.layer, graphic.layers[index]) ||
        !samePlainValue(found.emission, graphic.emission)) return false;
      const { drawing } = found;
      if (!drawing.shared) {
        attach(drawing.group, drawing);
        drawing.shared = true;
      }
      attach(group, drawing);
      return true;
    },
    keep(graphic: Graphic, index: number, group: THREE.Group, mesh: THREE.Object3D): ILayer {
      const drawing: ILayer = { nodes: [mesh], sheets: [], group, shared: false };
      prepared.set(address(graphic, index), {
        layer: graphic.layers[index]!, emission: graphic.emission, drawing,
      });
      return drawing;
    },
    finish(): (group: THREE.Group) => void {
      prepared.clear();
      return (group): void => {
        const layers = byKey.get(group);
        if (!layers) return;
        let moved: boolean = false;
        for (const layer of layers) {
          if (layer.group === group) continue;
          moved = true;
          for (const node of layer.nodes) group.add(node);
          for (const sheet of layer.sheets) sheet.key = group;
          layer.group = group;
        }
        if (moved) group.children.sort((a, b) => rank(a) - rank(b));
      };
    },
  };
}
