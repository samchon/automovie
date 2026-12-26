import type { IAutoMovieDrawCall } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import { parseInspectionRequest } from "../inspection-identity/parseInspectionRequest";
import type { ILoaded } from "./ILoaded";
import { createDrawInspection } from "./createDrawInspection";
import { submitDrawCall } from "./submitDrawCall";

/** What the draw page asks of a scene before it places or draws anything. */
describe("submitDrawCall", (): void => {
  /** A box with one camera of its own, and a renderer that says when it is reached. */
  async function submit(
    asComposed: boolean | undefined,
    view: string,
    text: string = "",
  ): Promise<string> {
    const scene: IAutoMovieRenderDrawScene = {
      scene: new THREE.Scene().add(
        new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial()),
      ),
      camera: new THREE.PerspectiveCamera(),
      views: {
        door: () => ({
          position: { x: 0, y: 1, z: 4 },
          target: { x: 0, y: 1, z: 0 },
        }),
      },
      ...(asComposed === undefined ? {} : { asComposed }),
      durationSeconds: 1, fps: 24, width: 4, height: 4,
      seek: async (): Promise<void> => assert.fail("The scene was placed"),
      dispose: (): void => {},
    };
    const keys: URLSearchParams = new URLSearchParams(text);
    const call: IAutoMovieDrawCall = {
      ...{ seconds: 0, view, width: 4, height: 4, frame: [0], scale: 1 },
      request: parseInspectionRequest((key: string): string | null => keys.get(key)),
    };
    const loaded = {
      name: "room",
      scene,
      inspection: createDrawInspection(),
      renderer: {
        get capabilities(): never {
          throw new Error("reached the renderer");
        },
      },
    } as unknown as ILoaded;
    return submitDrawCall(loaded, call).then(
      (): never => assert.fail("A picture was drawn"),
      (error: unknown): string => String(error),
    );
  }

  test.each([
    ["front", ""],
    ["0,1,4:0,1,0", ""],
    ["door@ortho", ""],
    ["film", "hide=box"],
    ["film", "parts=box"],
    ["film", "section=x:0"],
    ["film", "xray"],
    ["film", "surface=0"],
  ])("refuses %s %s of a scene drawn only as composed, and of no other", async (view, text): Promise<void> => {
    assert.match(await submit(true, view, text), /room is drawn only as composed/u);
    for (const asComposed of [undefined, false])
      assert.match(await submit(asComposed, view, text), /reached the renderer/u);
  });

  test.each([
    ["film", ""],
    ["door", ""],
    ["film", "shade=clay"],
    ["door", "shade=normal"],
  ])("draws %s %s of a scene drawn only as composed", async (view, text): Promise<void> => {
    assert.match(await submit(true, view, text), /reached the renderer/u);
  });
});
