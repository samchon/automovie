import type {
  IAutoMovieFilmOptics,
  IAutoMovieFilmShading,
} from "@automovie/interface";
import type {
  AutoMovieRenderFilmIndirectStage,
  AutoMovieRenderFilmResponseStage,
  IAutoMovieRenderDrawScene,
} from "@automovie/render";
import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit.ts";
import { InspectorMountRecording } from "../../../../../tooling/test-runner/src/support/viewer/InspectorMountRecording";
import type { IInspectorBeauty } from "./IInspectorBeauty";
import { drawInspectorBeauty } from "./drawInspectorBeauty";

describe("drawInspectorBeauty", (): void => {
  interface IStaged {
    beauty: IInspectorBeauty;
    steps: string[];
    indirect: AutoMovieRenderFilmIndirectStage.IDrawProps[];
    response: AutoMovieRenderFilmResponseStage.IDrawProps[];
  }

  function stage(): IStaged {
    const steps: string[] = [];
    const indirect: AutoMovieRenderFilmIndirectStage.IDrawProps[] = [];
    const response: AutoMovieRenderFilmResponseStage.IDrawProps[] = [];
    return {
      steps,
      indirect,
      response,
      beauty: {
        indirect: {
          draw: (
            props: AutoMovieRenderFilmIndirectStage.IDrawProps,
            drawBeauty: () => void,
          ): void => {
            indirect.push(props);
            steps.push("indirect:open");
            drawBeauty();
            steps.push("indirect:close");
          },
          dispose: (): void => {},
        },
        response: {
          draw: (props: AutoMovieRenderFilmResponseStage.IDrawProps): void => {
            response.push(props);
            steps.push("response");
          },
          dispose: (): void => {},
        },
      },
    };
  }

  function subject(
    extra: Pick<IAutoMovieRenderDrawScene, "optics" | "shading">,
  ): IAutoMovieRenderDrawScene {
    return {
      scene: new THREE.Scene(),
      camera: new THREE.PerspectiveCamera(),
      width: 100,
      height: 50,
      durationSeconds: 2,
      fps: 30,
      seek: async (): Promise<void> => {},
      dispose: (): void => {},
      ...extra,
    };
  }

  test("draws the response stage inside the indirect stage", (): void => {
    const staged: IStaged = stage();
    drawInspectorBeauty(staged.beauty, {
      renderer: new InspectorMountRecording.Renderer(),
      instance: subject({}),
      camera: new THREE.PerspectiveCamera(),
      seconds: 1,
      width: 64,
      height: 32,
    });
    assert.deepEqual(staged.steps, [
      "indirect:open",
      "response",
      "indirect:close",
    ]);
  });

  test("samples optics and shading at the drawn second as one sample", (): void => {
    const optics: IAutoMovieFilmOptics = { ev100: 9, toneMapping: "none" };
    const shading: IAutoMovieFilmShading = {};
    const asked: string[] = [];
    const staged: IStaged = stage();
    const instance: IAutoMovieRenderDrawScene = subject({
      optics: (seconds: number): IAutoMovieFilmOptics => {
        asked.push(`optics@${seconds}`);
        return optics;
      },
      shading: (seconds: number): IAutoMovieFilmShading => {
        asked.push(`shading@${seconds}`);
        return shading;
      },
    });
    const camera: THREE.Camera = new THREE.PerspectiveCamera();
    drawInspectorBeauty(staged.beauty, {
      renderer: new InspectorMountRecording.Renderer(),
      instance,
      camera,
      seconds: 1.25,
      width: 64,
      height: 32,
    });
    assert.deepEqual(asked, ["optics@1.25", "shading@1.25"]);
    const indirect: AutoMovieRenderFilmIndirectStage.IDrawProps =
      staged.indirect[0]!;
    assert.equal(indirect.shading, shading);
    assert.equal(indirect.optics, true);
    assert.equal(indirect.sample, 0);
    assert.equal(indirect.scene, instance.scene);
    assert.equal(indirect.camera, camera);
    assert.deepEqual(
      [indirect.seconds, indirect.width, indirect.height],
      [1.25, 64, 32],
    );
    const response: AutoMovieRenderFilmResponseStage.IDrawProps =
      staged.response[0]!;
    assert.equal(response.optics, optics);
    assert.equal(response.scene, instance.scene);
    assert.equal(response.camera, camera);
    assert.deepEqual(
      [response.seconds, response.width, response.height],
      [1.25, 64, 32],
    );
  });

  test("tells the indirect stage there are no optics when the subject has none", (): void => {
    const staged: IStaged = stage();
    drawInspectorBeauty(staged.beauty, {
      renderer: new InspectorMountRecording.Renderer(),
      instance: subject({}),
      camera: new THREE.PerspectiveCamera(),
      seconds: 0,
      width: 8,
      height: 8,
    });
    assert.equal(staged.indirect[0]!.optics, false);
    assert.equal(staged.indirect[0]!.shading, undefined);
    assert.equal(staged.response[0]!.optics, undefined);
  });
});
