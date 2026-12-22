import type { IAutoMovieSoftBounds } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { AutoMovieRenderClothDetail } from "../../index";

type Input = AutoMovieRenderClothDetail.IPlanProps<number>;
type Driver = AutoMovieRenderClothDetail.IDriver<AutoMovieRenderClothDetail.IChoice>;

/** A surface with the given extent. */
function frame(
  subject: string,
  bounds: IAutoMovieSoftBounds | null,
): AutoMovieRenderClothDetail.IFrame {
  return {
    subject,
    surface: {
      domain: subject, step: 0, bounds,
      mesh: { positions: [], normals: null, uvs: null, indices: null, skin: null },
    },
  };
}

/** A segment along x, whose half length is the radius of its sphere. */
function span(from: number, to: number): IAutoMovieSoftBounds {
  return { min: { x: from, y: 0, z: 0 }, max: { x: to, y: 0, z: 0 } };
}

/** A driver whose planner records each input and counts its calls as state. */
function recording(
  actors: readonly AutoMovieRenderClothDetail.IActor[],
): { inputs: Input[]; driver: Driver } {
  const inputs: Input[] = [];
  const driver: Driver = AutoMovieRenderClothDetail.createDriver({
    actors,
    plan: (input: Input): AutoMovieRenderClothDetail.IPlan<number, AutoMovieRenderClothDetail.IChoice> => {
      inputs.push(input);
      return {
        actors: input.actors.map(({ actor }: AutoMovieRenderClothDetail.IMeasuredActor) => ({
          actor, visible: true, projectedPixels: 1,
        })),
        state: inputs.length,
      };
    },
  });
  return { inputs, driver };
}

describe("createClothDetailDriver", (): void => {
  test("reads the drawing camera's world placement, zoom and delivered window", (): void => {
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(90, 2, 0.5, 40);
    const dolly: THREE.Group = new THREE.Group();
    dolly.position.set(1, 2, 3);
    dolly.rotation.y = Math.PI / 2;
    dolly.add(camera);
    camera.position.set(0, 0, 4);
    camera.zoom = 2;
    const { inputs, driver } = recording([]);
    driver.update({ camera, height: 720, time: 0, frames: [] });
    camera.setViewOffset(200, 100, 50, 25, 100, 50);
    driver.update({ camera, height: 360, time: 0, frames: [] });
    const whole: AutoMovieRenderClothDetail.ICamera = inputs[0]!.camera;
    const { position, rotation } = whole.camera;
    [position.x - 5, position.y - 2, position.z - 3,
      rotation.x, rotation.y - Math.SQRT1_2, rotation.z, rotation.w - Math.SQRT1_2]
      .forEach((error: number): void => assert.ok(Math.abs(error) < 1e-12));
    // Zoom 2 halves the tangent of the 45 degree half angle.
    assert.ok(Math.abs(Math.tan(whole.fovY * Math.PI / 360) - 0.5) < 1e-12);
    assert.deepEqual([whole.aspect, whole.near, whole.far, whole.height], [2, 0.5, 40, 720]);
    assert.equal(whole.crop, undefined);
    assert.deepEqual(inputs[1]!.camera.crop, { left: 0.25, top: 0.25, right: 0.75, bottom: 0.75 });
    assert.equal(inputs[1]!.camera.height, 360);
  });

  test("bounds each actor by its shown layers and leaves out an actor without one", (): void => {
    const { inputs, driver } = recording([
      { actor: "hero", layers: ["shirt", "coat", "scarf"], priority: true },
      { actor: "extra", layers: ["cape"] },
      { actor: "absent", layers: ["gown", "cord"] },
    ]);
    const choices: readonly AutoMovieRenderClothDetail.IChoice[] = driver.update({
      camera: new THREE.PerspectiveCamera(), height: 100, time: 0,
      frames: [
        frame("shirt", span(-1, 1)), frame("coat", span(3, 5)),
        frame("cape", span(10, 14)), frame("cord", null), frame("flag", span(0, 100)),
      ],
    });
    assert.deepEqual(inputs[0]!.actors, [
      { actor: "hero", sphere: { center: { x: 2, y: 0, z: 0 }, radius: 3 }, priority: true },
      { actor: "extra", sphere: { center: { x: 12, y: 0, z: 0 }, radius: 2 } },
    ]);
    assert.deepEqual(choices.map(({ actor }: AutoMovieRenderClothDetail.IChoice): string => actor), ["hero", "extra"]);
  });

  test("hands the planner its state while the clock runs forward and none after a seek back or a cut", (): void => {
    const { inputs, driver } = recording([]);
    const at = (time: number): void => {
      driver.update({ camera: new THREE.PerspectiveCamera(), height: 100, time, frames: [] });
    };
    at(1);
    at(1.5);
    at(1.5);
    at(0.5);
    at(0.75);
    driver.cut();
    at(1);
    assert.deepEqual(
      inputs.map(({ previous, elapsed }: Input): [number | null, number] => [previous, elapsed]),
      [[null, 0], [1, 0.5], [2, 0], [null, 0], [4, 0.25], [null, 0]],
    );
  });
});
