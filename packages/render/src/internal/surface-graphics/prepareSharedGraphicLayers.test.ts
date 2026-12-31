import type {
  IAutoMovieColor,
  IAutoMovieFont,
  IAutoMovieModel,
  IAutoMovieSurfaceGraphic,
  IAutoMovieTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import { buildSurfaceGraphicKey } from "./buildSurfaceGraphicKey";
import { prepare } from "./prepare";
import { prepareSharedGraphicLayers } from "./prepareSharedGraphicLayers";
import { SURFACE_GRAPHIC_KEY } from "./SURFACE_GRAPHIC_KEY";

const gray: IAutoMovieColor = { r: 0.5, g: 0.5, b: 0.5, a: null, hex: null };
const red: IAutoMovieColor = { r: 1, g: 0, b: 0, a: null, hex: null };

/** A board with one lit digit segment, which stands where the reading is. */
function reading(digit: number): IAutoMovieSurfaceGraphic {
  return {
    emission: { kind: "emissive", luminance: 100 },
    background: { r: 0, g: 0, b: 0, a: null, hex: null },
    layers: [
      { kind: "rect", color: gray, x: 0, y: 0, width: 1, height: 1 },
      { kind: "rect", color: red, x: 0.1 * digit, y: 0.25, width: 0.05, height: 0.5 },
    ],
  };
}

function build(
  graphic: IAutoMovieSurfaceGraphic,
  owned: { dispose(): void }[],
  shared?: ReturnType<typeof prepareSharedGraphicLayers>,
): THREE.Group {
  const result: ReturnType<typeof buildSurfaceGraphicKey> = buildSurfaceGraphicKey({
    ...(shared === undefined ? {} : { shared }),
    graphic,
    path: "$input.graphic",
    width: 2,
    depth: 1,
    image: (): undefined => undefined,
    font: (id: string): IAutoMovieFont => {
      throw new Error(`font ${id}`);
    },
    feed: (): THREE.Texture => {
      throw new Error("No layer is a feed.");
    },
    owned,
  });
  assert.ok(result.success);
  return result.value;
}

/** What a group draws, in the order of the draws. */
function picture(group: THREE.Object3D): string[] {
  return group.children
    .map((child: THREE.Object3D): string => {
      assert.ok(child instanceof THREE.Mesh);
      const material: THREE.MeshBasicMaterial = child.material;
      return JSON.stringify([
        child.renderOrder,
        material.colorWrite,
        material.color.getHex(),
        Array.from((child.geometry as THREE.BufferGeometry).getAttribute("position").array),
      ]);
    })
    .sort();
}

describe("prepareSharedGraphicLayers", (): void => {
  test("builds a layer that keys have in common once and draws each key as a fresh one", (): void => {
    for (const count of [4, 8]) {
      const graphics: IAutoMovieSurfaceGraphic[] = Array.from(
        { length: count },
        (_, digit): IAutoMovieSurfaceGraphic => reading(digit),
      );
      const owned: { dispose(): void }[] = [];
      const shared: ReturnType<typeof prepareSharedGraphicLayers> = prepareSharedGraphicLayers();
      const groups: THREE.Group[] = graphics.map((graphic): THREE.Group => build(graphic, owned, shared));
      const place: (group: THREE.Group) => void = shared.finish();
      const meshes = (): number => groups.reduce((sum, group): number => sum + group.children.length, 0);
      // The face, the digit and their seals for each key, and one board with its seal.
      assert.equal(meshes(), 4 * count + 2);
      const board: THREE.Object3D = groups[0]!.children[1]!;
      for (const key of [...graphics.keys(), ...[...graphics.keys()].reverse(), 0, 2, 2]) {
        place(groups[key]!);
        assert.deepEqual(picture(groups[key]!), picture(build(graphics[key]!, [])));
        assert.ok(groups[key]!.children.includes(board));
        assert.equal(meshes(), 4 * count + 2);
      }
      for (const resource of owned) resource.dispose();
    }
  });

  test("hides a screen and shows it again with the meshes it had", async (): Promise<void> => {
    const identity: IAutoMovieTransform = {
      translation: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    };
    const model: IAutoMovieModel = {
      id: "kiosk",
      name: null,
      origin: "generated",
      parts: [],
      body: null,
      materials: [],
      asset: null,
      affordances: [{ id: "screen", frame: identity, extent: null, width: 2, depth: 1 }],
    };
    const prop: IAutoMovieRenderModelObject = { object: new THREE.Group(), bones: new Map(), parts: new Map() };
    const graphics: IAutoMovieSurfaceGraphic[] = [reading(1), reading(7)];
    const prepared: Awaited<ReturnType<typeof prepare>> = await prepare({
      shot: {
        id: "test",
        surfaceGraphics: [{ node: "booth", surface: "screen", keys: graphics.map((graphic, time) => ({ time, graphic })) }],
      },
      scene: { nodes: [{ id: "booth", model: "kiosk", transform: identity, motion: null, pose: null }] },
      models: [model],
      resolveNode: (): IAutoMovieRenderModelObject => prop,
    });
    assert.ok(prepared.success);
    const root: THREE.Object3D | undefined = prop.object.children.find(
      (child): boolean => child.userData[SURFACE_GRAPHIC_KEY] === true,
    );
    assert.ok(root !== undefined);
    const show = (key: number | null): void =>
      prepared.value.apply({
        shotId: "test",
        surfaceGraphics: key === null ? [] : [{ node: "booth", surface: "screen", key, graphic: graphics[key]! }],
      });
    const visible = (): boolean[] => root.children.map((group): boolean => group.visible);

    show(1);
    const held: THREE.Object3D[] = [...root.children[1]!.children];
    const drawn: string[] = picture(root.children[1]!);
    let released: number = 0;
    for (const mesh of held)
      (mesh as THREE.Mesh).geometry.addEventListener("dispose", (): void => {
        ++released;
      });
    show(null);
    assert.deepEqual(visible(), [false, false]);
    show(1);
    assert.deepEqual(visible(), [false, true]);
    assert.deepEqual(root.children[1]!.children, held);
    assert.deepEqual(picture(root.children[1]!), drawn);
    assert.equal(released, 0);
    prepared.value.dispose();
  });
});
