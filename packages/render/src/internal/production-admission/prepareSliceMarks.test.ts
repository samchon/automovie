import { nclose } from "@automovie/config";
import type { IAutoMovieMark } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import type { IAutoMovieRenderFilmProduction } from "../../film/IAutoMovieRenderFilmProduction";
import { prepareMarkFilmProduction } from "./prepareMarkFilmProduction";
import { prepareSliceMarks } from "./prepareSliceMarks";
import { prepareSliceMeshes } from "./prepareSliceMeshes";

/** A unit body and a coat that leaves it through its side at x = 0.5. */
function outfit(): { scene: THREE.Scene; hero: THREE.Group } {
  const scene: THREE.Scene = new THREE.Scene();
  const hero: THREE.Group = new THREE.Group();
  hero.name = "hero";
  const body: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1));
  body.name = "body";
  hero.add(body);
  const coat: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 0.5));
  coat.name = "soft:hero:coat";
  coat.position.x = 0.5;
  scene.add(hero, coat);
  return { scene, hero };
}

const slices: IAutoMovieRenderFilmProduction["slices"] = [{
  path: "hero", height: 0.1,
  layers: [{ layer: "body", pattern: "hero/body" }, { layer: "coat", pattern: "soft:hero:coat" }],
}];

describe("prepareSliceMarks", (): void => {
  test("cuts the outfit where the scene shows it at each reading", (): void => {
    const { scene, hero } = outfit();
    const read = prepareSliceMarks({ scene, slices }, prepareMarkFilmProduction({}))(
      (kind: string): boolean => kind === "slice/coat",
    );
    const crossings = (): number[][] => read(0).flatMap(({ kind, shape }: IAutoMovieMark): number[][] =>
      kind === "slice-crossing" && shape.type === "points" ? [[...shape.points]] : []);
    const first: number[][] = crossings().sort((a, b) => a[2]! - b[2]!);
    assert.equal(first.length, 2);
    first.forEach((point: number[], i: number): void =>
      [0.5, 0.1, i === 0 ? -0.25 : 0.25].forEach((value: number, axis: number): void =>
        assert.ok(nclose(point[axis]!, value, 1e-9))));
    assert.deepEqual(new Set(read(0).map(({ kind }: IAutoMovieMark): string => kind)),
      new Set(["slice/body", "slice/coat", "slice-crossing"]));
    hero.position.x = -2;
    assert.deepEqual(crossings(), []);
  });

  test("traverses the scene once, follows its changes and shares a pattern between cuts", (): void => {
    const { scene, hero } = outfit();
    const patterns: ReadonlySet<string> = new Set(["hero/body", "soft:**"]);
    const select: ReturnType<typeof prepareSliceMeshes> = prepareSliceMeshes(scene, patterns);
    const traverse: THREE.Scene["traverse"] = scene.traverse;
    scene.traverse = (): void => assert.fail("The mounted scene was traversed again");
    const first: ReturnType<typeof select> = select();
    const [body, coat] = [hero.children[0]!, scene.children[1]!];
    assert.deepEqual([...first], [["hero/body", [body]], ["soft:**", [coat]]]);
    hero.position.x = 3;
    coat.visible = false;
    assert.equal(select(), first);
    const hat: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1));
    hat.name = "soft:hero:hat";
    scene.add(hat);
    assert.deepEqual(select().get("soft:**"), [coat, hat]);
    scene.remove(hat);
    assert.deepEqual(select().get("soft:**"), [coat]);
    scene.add(body);
    assert.deepEqual(select().get("hero/body"), []);
    hero.add(body);
    assert.deepEqual(select().get("hero/body"), [body]);
    // What joins a group after the group itself is followed too, until the group leaves.
    const rack: THREE.Group = new THREE.Group();
    scene.add(rack);
    rack.add(hat);
    assert.deepEqual(select().get("soft:**"), [coat, hat]);
    scene.remove(rack);
    const kept: ReturnType<typeof select> = select();
    assert.deepEqual(kept.get("soft:**"), [coat]);
    rack.remove(hat);
    assert.equal(select(), kept);
    scene.traverse = traverse;

    let vertices: number = 0;
    const mesh: THREE.Mesh = body as THREE.Mesh;
    const read: THREE.Mesh["getVertexPosition"] = mesh.getVertexPosition.bind(mesh);
    mesh.getVertexPosition = (index: number, target: THREE.Vector3): THREE.Vector3 => {
      ++vertices;
      return read(index, target);
    };
    const layers = [{ layer: "body", pattern: "hero/body" }];
    prepareSliceMarks({ scene, slices: [
      { path: "hero", height: 0.1, layers }, { path: "hero", height: 0.2, layers },
    ] }, prepareMarkFilmProduction({}))((): boolean => true)(0);
    assert.equal(vertices, mesh.geometry.getAttribute("position").count);
  });

  test("leaves the scene unread without a slice kind and refuses a layer that is not drawn", (): void => {
    const { scene } = outfit();
    const others = prepareMarkFilmProduction({});
    assert.equal(prepareSliceMarks({ scene }, others), others);
    scene.clear();
    const prepare = prepareSliceMarks({ scene, slices }, others);
    assert.deepEqual(prepare((): boolean => false)(0), []);
    assert.throws(() => prepare((): boolean => true)(0), /slice layer "body" selects no drawn mesh/u);
  });
});
