import * as THREE from "three";

import type {
  AutoMovieViewerDisplay,
  IAutoMovieViewerInspectorSceneHost,
} from "../../../index";
import { InspectorMountRecording } from "./InspectorMountRecording";

/**
 * Give a recording host a WebGL-like renderer with a canvas of its own and a page
 * its pictures are copied to. Nothing is drawn: the renderer keeps its canvas's
 * size and state, and the page keeps what is copied.
 */
export function createPageRecording(): createPageRecording.IRecording {
  const host: InspectorMountRecording.Host = new InspectorMountRecording.Host();
  const opened: AutoMovieViewerDisplay.IDrawingExtent[] = [];
  const placed: createPageRecording.IPlaced[] = [];
  const targets: string[] = [];
  let canvas: [number, number] = [0, 0];
  let ratio: number = 1;
  const viewport: THREE.Vector4 = new THREE.Vector4();
  const context = {
    MAX_TEXTURE_SIZE: 1,
    MAX_RENDERBUFFER_SIZE: 2,
    MAX_VIEWPORT_DIMS: 3,
    SCISSOR_BOX: 4,
    SCISSOR_TEST: 5,
    get drawingBufferWidth(): number {
      return canvas[0];
    },
    get drawingBufferHeight(): number {
      return canvas[1];
    },
    getExtension: (name: string): object | null =>
      name === "EXT_color_buffer_float" ? {} : null,
    getParameter: (name: number): unknown =>
      name === 3 ? [8_192, 8_192] : name === 4 ? [0, 0, ...canvas] : 8_192,
    isEnabled: (): boolean => false,
  };
  return {
    host: {
      size: () => host.size(),
      requestFrame: (callback) => host.requestFrame(callback),
      cancelFrame: (handle) => host.cancelFrame(handle),
      createRenderer: (): IAutoMovieViewerInspectorSceneHost.ICreated => {
        const drawn: InspectorMountRecording.Renderer =
          new InspectorMountRecording.Renderer();
        const count: InspectorMountRecording.Renderer["render"] =
          drawn.render.bind(drawn);
        const renderer = Object.assign(drawn, {
          render: (scene: THREE.Object3D, camera: THREE.Camera): void => {
            const target: THREE.WebGLRenderTarget | null =
              drawn.getRenderTarget();
            targets.push(
              target === null ? "canvas" : `${target.width}x${target.height}`,
            );
            count(scene, camera);
          },
          setPixelRatio: (next: number): void => {
            ratio = next;
          },
          setSize: (width: number, height: number): void => {
            canvas = [Math.floor(width * ratio), Math.floor(height * ratio)];
            viewport.set(0, 0, width, height);
          },
          getContext: () => context,
          getPixelRatio: (): number => ratio,
          getDrawingBufferSize: (size: THREE.Vector2): THREE.Vector2 =>
            size.set(...canvas),
          getActiveCubeFace: (): number => 0,
          getActiveMipmapLevel: (): number => 0,
          getViewport: (into: THREE.Vector4): THREE.Vector4 =>
            into.copy(viewport),
          getCurrentViewport: (into: THREE.Vector4): THREE.Vector4 =>
            into.copy(viewport).multiplyScalar(ratio),
          getScissor: (into: THREE.Vector4): THREE.Vector4 =>
            into.copy(viewport),
          getScissorTest: (): boolean => false,
          setViewport: (): void => {},
          setScissor: (): void => {},
          setScissorTest: (): void => {},
          resetState: (): void => {},
          copyFramebufferToTexture: (): void => {},
        });
        return {
          renderer,
          compositor: renderer as unknown as THREE.WebGLRenderer,
          page: {
            open: (size): void => {
              opened.push(size);
            },
            place: (area): void => {
              placed.push({ ...area, canvas: `${canvas[0]}x${canvas[1]}` });
            },
          },
        };
      },
    },
    clock: host,
    opened,
    placed,
    targets,
  };
}

/** Types of the recording page. */
export namespace createPageRecording {
  /** The host with what its page was given. */
  export interface IRecording {
    /** The host to mount on. */
    readonly host: IAutoMovieViewerInspectorSceneHost;

    /** The host whose frames the test runs. */
    readonly clock: InspectorMountRecording.Host;

    /** Every size the page was opened with. */
    readonly opened: readonly AutoMovieViewerDisplay.IDrawingExtent[];

    /** Every picture copied to the page. */
    readonly placed: IPlaced[];

    /** What each render drew into: `canvas`, or a target's `width`x`height`. */
    readonly targets: string[];
  }

  /** One copied picture. */
  export interface IPlaced extends IAutoMovieViewerInspectorSceneHost.IArea {
    /** Size of the canvas it was drawn on, as `width`x`height`. */
    readonly canvas: string;
  }
}
