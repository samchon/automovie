import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieFilmOptics,
  IAutoMovieFilmShading,
} from "@automovie/interface";
import {
  type AutoMovieRenderFilmIndirectStage,
  type AutoMovieRenderFilmResponseStage,
  type AutoMovieRenderInspection,
  AutoMovieRenderPass,
  type IAutoMovieRenderDrawScene,
  type IAutoMovieRenderPass,
} from "@automovie/render";
import * as THREE from "three";

import { InspectorMountRecording } from "../test/viewer/InspectorMountRecording";
import type { IInspectorPassDrawProps } from "./IInspectorPassDrawProps";
import type { IInspectorStages } from "./IInspectorStages";
import { drawInspectorPass } from "./drawInspectorPass";

describe("drawInspectorPass", (): void => {
  interface IStaged {
    stages: IInspectorStages;
    steps: string[];
    indirect: AutoMovieRenderFilmIndirectStage.IDrawProps[];
    response: AutoMovieRenderFilmResponseStage.IDrawProps[];
    shade: AutoMovieRenderInspection.IDrawShadeProps[];
  }

  /** A WebGL renderer that the doubles never call. */
  function webgl(): THREE.WebGLRenderer {
    return Object.create(THREE.WebGLRenderer.prototype) as THREE.WebGLRenderer;
  }

  function stage(): IStaged {
    const steps: string[] = [];
    const indirect: AutoMovieRenderFilmIndirectStage.IDrawProps[] = [];
    const response: AutoMovieRenderFilmResponseStage.IDrawProps[] = [];
    const shade: AutoMovieRenderInspection.IDrawShadeProps[] = [];
    return {
      steps,
      indirect,
      response,
      shade,
      stages: {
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
          accumulate: (): void => {
            steps.push("accumulate");
          },
          dispose: (): void => {},
        },
        display: {
          draw: (_props, draw: () => void): void => {
            steps.push("display:open");
            draw();
            steps.push("display:close");
          },
          reduce: (): void => {
            steps.push("reduce");
          },
          dispose: (): void => {},
        },
        lens: new THREE.PerspectiveCamera(),
        shade: {
          draw: (props: AutoMovieRenderInspection.IDrawShadeProps): void => {
            shade.push(props);
            steps.push("shade");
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

  function pass(id: string): IAutoMovieRenderPass {
    return AutoMovieRenderPass.list().find(
      (built: IAutoMovieRenderPass): boolean => built.id === id,
    )!;
  }

  function props(
    given: Partial<IInspectorPassDrawProps>,
  ): IInspectorPassDrawProps {
    return {
      renderer: new InspectorMountRecording.Renderer(),
      compositor: null,
      instance: subject({}),
      pass: pass("beauty"),
      camera: new THREE.PerspectiveCamera(),
      seconds: 1,
      width: 64,
      height: 32,
      ...given,
    };
  }

  test("draws the response stage inside the indirect stage", (): void => {
    const staged: IStaged = stage();
    drawInspectorPass(staged.stages, props({}));
    assert.deepEqual(staged.steps, [
      "indirect:open",
      "response",
      "indirect:close",
    ]);
    assert.equal(staged.response[0]!.alpha, undefined);
  });

  test("draws a pass that averages no samples through the optics alone, with its alpha", (): void => {
    const staged: IStaged = stage();
    drawInspectorPass(staged.stages, props({ pass: pass("graphics") }));
    assert.deepEqual(staged.steps, ["response"]);
    assert.equal(staged.response[0]!.alpha, "coverage");
  });

  test("draws any other pass by its own drawer with the request's settings", (): void => {
    const staged: IStaged = stage();
    const compositor: THREE.WebGLRenderer = webgl();
    drawInspectorPass(
      staged.stages,
      props({ compositor, pass: pass("depth"), settings: "relative" }),
    );
    assert.deepEqual(staged.steps, ["shade"]);
    const [drawn] = staged.shade;
    assert.equal(drawn!.renderer, compositor);
    assert.deepEqual(
      [drawn!.shade, drawn!.settings, drawn!.width, drawn!.height],
      ["depth", "relative", 64, 32],
    );
  });

  test("renders the scene plainly for such a pass without a WebGL renderer", (): void => {
    const staged: IStaged = stage();
    const drawn: THREE.Object3D[] = [];
    const renderer: InspectorMountRecording.Renderer =
      new InspectorMountRecording.Renderer();
    renderer.render = (scene: THREE.Object3D): void => {
      drawn.push(scene);
    };
    const instance: IAutoMovieRenderDrawScene = subject({});
    drawInspectorPass(
      staged.stages,
      props({ renderer, instance, pass: pass("clay") }),
    );
    assert.deepEqual(staged.steps, []);
    assert.deepEqual(drawn, [instance.scene]);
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
    drawInspectorPass(staged.stages, props({ instance, camera, seconds: 1.25 }));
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

  test("draws a subject without optics into the multisampled frame, and one with them past it", (): void => {
    const plain: IStaged = stage();
    drawInspectorPass(plain.stages, props({ compositor: webgl(), supersample: 2 }));
    assert.deepEqual(plain.steps, [
      "indirect:open",
      "display:open",
      "response",
      "display:close",
      "indirect:close",
    ]);
    assert.equal(plain.response[0]!.supersample, 2);

    const lit: IStaged = stage();
    drawInspectorPass(
      lit.stages,
      props({
        compositor: webgl(),
        instance: subject({
          optics: (): IAutoMovieFilmOptics => ({ ev100: 9, toneMapping: "none" }),
        }),
      }),
    );
    assert.deepEqual(lit.steps, ["indirect:open", "response", "indirect:close"]);
  });

  test("shows the average of samples drawn before without drawing the scene again", (): void => {
    const staged: IStaged = stage();
    const sampled: IAutoMovieFilmOptics = {
      ev100: 9,
      toneMapping: "none",
      shutter: { angle: 180 },
      samples: 8,
    };
    drawInspectorPass(staged.stages, props({ compositor: webgl(), sampled }));
    assert.deepEqual(staged.steps, ["response"]);
    assert.equal(staged.response[0]!.accumulated, true);
    assert.equal(staged.response[0]!.optics, sampled);
  });

  test("tells the indirect stage there are no optics when the subject has none", (): void => {
    const staged: IStaged = stage();
    drawInspectorPass(staged.stages, props({ seconds: 0 }));
    assert.equal(staged.indirect[0]!.optics, false);
    assert.equal(staged.indirect[0]!.shading, undefined);
    assert.equal(staged.response[0]!.optics, undefined);
  });
});
