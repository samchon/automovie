import {
  AutoMovieEngineAffordanceArticulation,
  AutoMovieEnginePractical,
  AutoMovieEngineRenderNode,
  AutoMovieEngineRenderTexture,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieFilmOptics,
  IAutoMovieFont,
  IAutoMovieImage,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieSurfaceGraphicLayerFeed,
  IAutoMovieSurfaceGraphicLayerImage,
  IAutoMovieSurfaceGraphicTrack,
  IAutoMovieTransform,
} from "@automovie/interface";
import * as THREE from "three";

import { AutoMovieRenderTypography } from "../typography/AutoMovieRenderTypography";
import { AutoMovieRenderFilmResponseStage } from "./AutoMovieRenderFilmResponseStage";
import { AutoMovieRenderMaterial } from "./AutoMovieRenderMaterial";
import { AutoMovieRenderSurfaceGraphicKey } from "./AutoMovieRenderSurfaceGraphicKey";
import { AutoMovieRenderThreeKind } from "./AutoMovieRenderThreeKind";
import type { IAutoMovieRenderFilmResponseRenderer } from "./IAutoMovieRenderFilmResponseRenderer";
import type { IAutoMovieRenderMaterialShaderPatch } from "./IAutoMovieRenderMaterialShaderPatch";
import type { IAutoMovieRenderMaterialShaderSource } from "./IAutoMovieRenderMaterialShaderSource";
import type { IAutoMovieRenderModelObject } from "./IAutoMovieRenderModelObject";
import type { IAutoMovieRenderPrepareSurfaceGraphicsProps } from "./IAutoMovieRenderPrepareSurfaceGraphicsProps";
import type { IAutoMovieRenderSurfaceGraphicLegibility } from "./IAutoMovieRenderSurfaceGraphicLegibility";
import type { IAutoMovieRenderSurfaceGraphicsObject } from "./IAutoMovieRenderSurfaceGraphicsObject";
import { decodeImage } from "../internal/material-textures/decodeImage";
import { buildSurfaceGraphicKey } from "../internal/surface-graphics/buildSurfaceGraphicKey";
import { createSurfaceGraphicMaterial } from "../internal/surface-graphics/createSurfaceGraphicMaterial";

/*
 * Lift of every graphic above its surface along the frame's `+Y`, metres: half
 * a millimetre, so the face does not fight the prop's own surface for depth.
 */
const LIFT: number = 0.0005;

/** Mount surface graphics and control their pass visibility. */
export namespace AutoMovieRenderSurfaceGraphic {
  /**
   * Hide the visible graphic roots for a pass that omits surface graphics.
   *
   * The returned function restores those roots. Hidden roots and selected keys
   * retain their previous state.
   *
   * @param scene The scene containing the mounted graphics.
   * @returns The restore function for this pass.
   */
  export function hide(scene: THREE.Scene): () => void {
    const hidden: THREE.Object3D[] = [];
    scene.traverse((object: THREE.Object3D): void => {
      if (
        object.userData[AutoMovieRenderSurfaceGraphicKey] === true &&
        object.visible
      ) {
        object.visible = false;
        hidden.push(object);
      }
    });
    return (): void => {
      for (const object of hidden) object.visible = true;
    };
  }

  /**
   * Mount the graphics of one shot and prepare their key playback.
   *
   * Each track mounts a named group half a millimetre above its surface. A
   * fixed surface rides the mounted model root. An articulated surface rides
   * its built rigid part, keeping the authored model-rest reading frame even
   * when that part is already posed.
   *
   * Each root holds one group per key, clipped to a declared outline. Use the
   * returned `apply` to select the key at a shot-local second. Each placed prop
   * keeps its own key state.
   *
   * Listed fonts decode before graphics are built. Text with no font uses the
   * system UI font. Images carried by the model decode from their PNG bytes.
   * Other images use the supplied loader. Textures use sRGB and start with the
   * image's top row at the face's top.
   *
   * @param props The shot, scene, model registry and mounted model lookup.
   * @returns A shot-owned graphics handle. Dispose it when the shot retires.
   * @throws When a listed font cannot decode or a track lacks its mounted
   *   model, a sized surface, its rigid carrier or a required image. Resources
   *   already created are released on refusal.
   */
  export async function prepare(
    props: IAutoMovieRenderPrepareSurfaceGraphicsProps,
  ): Promise<IAutoMovieRenderSurfaceGraphicsObject> {
    const tracks: readonly IAutoMovieSurfaceGraphicTrack[] =
      props.shot.surfaceGraphics ?? [];
    const models: Map<string, IAutoMovieModel> = new Map(
      props.models.map((model: IAutoMovieModel): [string, IAutoMovieModel] => [
        model.id,
        model,
      ]),
    );
    const modelOfNode: Map<string, string> = new Map(
      props.scene.nodes.map(
        (node: { id: string; model: string }): [string, string] => [
          node.id,
          node.model,
        ],
      ),
    );
    const owned: IPrepareSurfaceGraphicsOwnedItem[] = [];
    const textures: Map<string, THREE.Texture> = new Map();
    const roots: THREE.Group[] = [];
    const keyGroups: THREE.Group[][] = [];
    const feeds: IFeed[] = [];

    // Whether the feed targets hold display-encoded pictures from the film
    // response stage, which their materials decode, or plain linear light.
    const encoded: IPrepareSurfaceGraphicsEncoded = { value: 0 };
    function release(): void {
      for (const root of roots) root.removeFromParent();
      for (const resource of owned) resource.dispose();
      for (const texture of textures.values()) texture.dispose();
      for (const feed of feeds) {
        feed.target.dispose();
        feed.standIn.dispose();
        feed.stage?.dispose();
      }
    }

    try {
      // Every listed font decodes before anything is built, so a font the
      // decoder refuses refuses the shot before any frame is drawn.
      const fonts: Map<string, IAutoMovieFont> =
        (props.shot.fonts ?? []).length === 0
          ? new Map()
          : await AutoMovieRenderTypography.decodeFontSources({
              sources: props.shot.fonts!,
              ...(props.readFontAsset === undefined
                ? {}
                : { readAsset: props.readFontAsset }),
            });
      for (const track of tracks) {
        const label: string =
          AutoMovieEngineRenderNode.autoMovieSurfaceGraphicNodeName(
            track.node,
            track.surface,
          );
        const model: IAutoMovieModel | undefined = models.get(
          modelOfNode.get(track.node) ?? "",
        );
        const object: IAutoMovieRenderModelObject | undefined = props.resolveNode(
          track.node,
        );
        const surface: IAutoMovieAffordance | undefined = (
          model?.affordances ?? []
        ).find(
          (entry: IAutoMovieAffordance): boolean => entry.id === track.surface,
        );
        if (model === undefined || object === undefined)
          throw new Error(`Surface graphic "${label}" has no mounted prop model`);
        if (
          surface?.kind !== "surface" ||
          surface.width! <= 0 ||
          surface.depth! <= 0
        )
          throw new Error(
            `Surface graphic "${label}" names no sized "surface" affordance of model "${model.id}"`,
          );

        const carrier: IAutoMovieModelPart | undefined =
          AutoMovieEngineAffordanceArticulation.surfaceCarrier(
            surface,
            model.affordances,
            model.parts,
          );
        const parent: THREE.Object3D | undefined =
          surface.rides === undefined
            ? object.object
            : carrier === undefined
              ? undefined
              : object.parts.get(carrier.id);
        if (parent === undefined)
          throw new Error(
            `Surface graphic "${label}" has no built rigid carrier for articulation "${surface.rides}"`,
          );

        // Decode each distinct image the track's layers name, model-scoped for
        // carried images, path-scoped for project assets.
        for (const key of track.keys)
          for (const layer of key.graphic.layers)
            if (layer.kind === "image") {
              const id: string = imageKey(model, layer.asset);
              if (!textures.has(id)) {
                const texture: THREE.Texture = await loadImage(
                  model,
                  layer,
                  label,
                  props,
                );
                textures.set(id, texture);
                // Surface images are sRGB with their first row at v = 0.
                texture.colorSpace = THREE.SRGBColorSpace;
                texture.flipY = false;
                texture.needsUpdate = true;
              }
            }

        const root: THREE.Group = new THREE.Group();
        root.name = label;
        root.userData[AutoMovieRenderSurfaceGraphicKey] = true;
        const { translation, rotation }: typeof surface.frame = surface.frame;
        root.position.set(translation.x, translation.y, translation.z);
        root.quaternion.set(rotation.x, rotation.y, rotation.z, rotation.w);
        if (carrier !== undefined && carrier.transform !== null)
          bindReadingFrame(root, carrier.transform);
        const lifted: THREE.Group = new THREE.Group();
        lifted.position.y = LIFT;
        root.add(lifted);
        const groups: THREE.Group[] = track.keys.map(
          (key: IAutoMovieSurfaceGraphicTrack["keys"][number]): THREE.Group => {
            const made: IFeed[] = [];
            const meshes: THREE.Mesh<THREE.BufferGeometry, THREE.Material>[] = [];
            const group: THREE.Group = buildSurfaceGraphicKey({
              graphic: key.graphic,
              feed: (layer: IAutoMovieSurfaceGraphicLayerFeed): THREE.Texture => {
                // As wide as the box's aspect on the face, `pixels` high, by the
                // rule the render inventory counts the target with.
                const target: THREE.WebGLRenderTarget =
                  new THREE.WebGLRenderTarget(
                    AutoMovieEngineRenderTexture.autoMovieSurfaceFeedWidth(
                      layer,
                      surface.width!,
                      surface.depth!,
                    ),
                    layer.pixels,
                  );
                const standIn: THREE.Material =
                  key.graphic.background === null
                    ? new THREE.MeshBasicMaterial({
                        colorWrite: false,
                        depthWrite: false,
                        transparent: true,
                      })
                    : createSurfaceGraphicMaterial(
                        key.graphic.emission,
                        key.graphic.background,
                      );
                made.push({
                  target,
                  standIn,
                  camera: layer.camera,
                  mesh: null!,
                  group: null!,
                  stage: null,
                });
                feeds.push(made[made.length - 1]!);
                return target.texture;
              },
              feeds: meshes,
              width: surface.width!,
              depth: surface.depth!,
              ...(surface.outline === undefined
                ? {}
                : { outline: surface.outline }),
              image: (asset: string): THREE.Texture =>
                textures.get(imageKey(model, asset))!,
              font: (id: string): IAutoMovieFont => {
                const font: IAutoMovieFont | undefined = fonts.get(id);
                if (font === undefined)
                  throw new Error(
                    `Surface graphic "${label}" names font "${id}", which the shot does not list`,
                  );
                return font;
              },
              owned,
            });
            made.forEach((feed: IFeed, index: number): void => {
              feed.mesh = meshes[index]!;
              feed.group = group;
              AutoMovieRenderMaterial.addShaderPatch(
                feed.mesh.material,
                decodeFeedPatch(encoded),
              );
            });
            group.visible = false;
            lifted.add(group);
            return group;
          },
        );
        parent.add(root);
        roots.push(root);
        keyGroups.push(groups);
      }
    } catch (error) {
      release();
      throw error;
    }

    let disposed: boolean = false;
    return {
      apply: (seconds: number): void => {
        if (seconds < 0 || seconds >= props.shot.duration)
          throw new RangeError(
            `Surface graphics sample ${seconds} s must be inside the shot`,
          );
        tracks.forEach(
          (track: IAutoMovieSurfaceGraphicTrack, index: number): void => {
            const shown: number = AutoMovieEnginePractical.sampleSurfaceGraphicKey(
              track,
              seconds,
            );
            keyGroups[index]!.forEach((group: THREE.Group, key: number): void => {
              group.visible = key === shown;
            });
          },
        );
      },
      renderFeeds: (
        renderer: IAutoMovieRenderFilmResponseRenderer,
        scene: THREE.Scene,
        camera: (id: string) => THREE.Camera | undefined,
        response?: IPrepareSurfaceGraphicsRenderFeedsResponse,
      ): void => {
        const shown: IFeed[] = feeds.filter(
          (feed: IFeed): boolean =>
            feed.group.visible && feed.group.parent?.parent?.visible === true,
        );
        if (shown.length === 0) return;
        encoded.value = response === undefined ? 0 : 1;

        // Every feed draws as its background inside a feed, so no screen shows
        // a view of itself and the feed stays one level deep.
        const materials: THREE.Material[] = feeds.map(
          (feed: IFeed): THREE.Material => feed.mesh.material,
        );
        for (const feed of feeds) feed.mesh.material = feed.standIn;
        const previous: THREE.WebGLRenderTarget | null =
          renderer.getRenderTarget();
        try {
          for (const feed of shown) {
            const view: THREE.Camera | undefined = camera(feed.camera);
            if (view === undefined)
              throw new Error(
                `Surface feed camera "${feed.camera}" is not built`,
              );
            const perspective: THREE.PerspectiveCamera | null =
              AutoMovieRenderThreeKind.isPerspectiveCamera(view) ? view : null;
            const aspect: number | undefined = perspective?.aspect;
            if (perspective !== null) {
              perspective.aspect = feed.target.width / feed.target.height;
              perspective.updateProjectionMatrix();
            }

            // The camera gets its own aspect back even when the draw throws.
            try {
              renderer.setRenderTarget(feed.target);
              if (response === undefined) renderer.render(scene, view);
              else {
                // The film's own response, so the screen shows the exposed and
                // graded picture; each feed keeps a stage at its own raster.
                feed.stage ??= new AutoMovieRenderFilmResponseStage();
                feed.stage.draw({
                  renderer,
                  scene,
                  camera: view,
                  optics: response.optics,
                  seconds: response.seconds,
                  width: feed.target.width,
                  height: feed.target.height,
                });
              }
            } finally {
              if (perspective !== null) {
                perspective.aspect = aspect!;
                perspective.updateProjectionMatrix();
              }
            }
          }
        } finally {
          renderer.setRenderTarget(previous);
          feeds.forEach((feed: IFeed, index: number): void => {
            feed.mesh.material = materials[index]!;
          });
        }
      },
      dispose: (): void => {
        if (disposed) return;
        disposed = true;
        release();
      },
    };
  }

  /**
   * Read how a mounted graphic shows through a delivery camera at the current
   * pose: whether the surface's whole rectangle is in frame with its printed
   * side toward the camera, how squarely it faces the camera and how many
   * pixels it spans. A graphic on an articulated panel is read where the panel
   * is posed now. Update the scene's world matrices and the camera's projection
   * first.
   *
   * @param scene The scene holding the mounted graphics.
   * @param camera The delivery camera.
   * @param node The placed prop's node id.
   * @param surface The surface affordance id.
   * @param size The surface's width and depth, metres.
   * @param viewport The delivered frame's size, pixels.
   * @returns The reading; ound is false when the graphic is not mounted.
   */
  export function legibility(
    scene: THREE.Object3D,
    camera: THREE.Camera,
    node: string,
    surface: string,
    size: IAutoMovieRenderSurfaceGraphicLegibility.ISize,
    viewport: IAutoMovieRenderSurfaceGraphicLegibility.IViewport,
  ): IAutoMovieRenderSurfaceGraphicLegibility {
    const root: THREE.Object3D | undefined = scene.getObjectByName(
      AutoMovieEngineRenderNode.autoMovieSurfaceGraphicNodeName(node, surface),
    );
    if (root === undefined)
      return {
        found: false,
        inFrame: false,
        facing: 0,
        pixels: { width: 0, height: 0 },
      };
    const corners: THREE.Vector3[] = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(
      ([x, z]: number[]): THREE.Vector3 =>
        new THREE.Vector3(
          (x! * size.width) / 2,
          0,
          (z! * size.depth) / 2,
        ).applyMatrix4(root.matrixWorld),
    );
    const centre: THREE.Vector3 = new THREE.Vector3().applyMatrix4(
      root.matrixWorld,
    );
    const normal: THREE.Vector3 = new THREE.Vector3(0, 1, 0)
      .transformDirection(root.matrixWorld)
      .normalize();
    const eye: THREE.Vector3 = new THREE.Vector3().setFromMatrixPosition(
      camera.matrixWorld,
    );
    const toward: THREE.Vector3 = eye.sub(centre).normalize();
    const facing: number = normal.dot(toward);
    const projected: THREE.Vector3[] = corners.map(
      (corner: THREE.Vector3): THREE.Vector3 => corner.clone().project(camera),
    );
    const inside: boolean = projected.every(
      (point: THREE.Vector3): boolean =>
        Math.abs(point.x) <= 1 &&
        Math.abs(point.y) <= 1 &&
        Math.abs(point.z) <= 1,
    );
    const xs: number[] = projected.map(
      (point: THREE.Vector3): number => point.x,
    );
    const ys: number[] = projected.map(
      (point: THREE.Vector3): number => point.y,
    );
    return {
      found: true,
      inFrame: inside && facing > 0,
      facing,
      pixels: {
        width: ((Math.max(...xs) - Math.min(...xs)) * viewport.width) / 2,
        height: ((Math.max(...ys) - Math.min(...ys)) * viewport.height) / 2,
      },
    };
  }
}

/*
 * Convert the model-rest reading frame into the carrier's rest frame before
 * attaching it. The carrier can already be posed when a new shot is built.
 * Keep the matrix product intact for carriers with nonuniform scale.
 */
function bindReadingFrame(
  root: THREE.Group,
  carrier: IAutoMovieTransform,
): void {
  const frame: THREE.Matrix4 = new THREE.Matrix4().compose(
    new THREE.Vector3(
      carrier.translation.x,
      carrier.translation.y,
      carrier.translation.z,
    ),
    new THREE.Quaternion(
      carrier.rotation.x,
      carrier.rotation.y,
      carrier.rotation.z,
      carrier.rotation.w,
    ),
    new THREE.Vector3(carrier.scale.x, carrier.scale.y, carrier.scale.z),
  );
  if (frame.determinant() === 0)
    throw new Error(
      `Surface graphic "${root.name}" has a non-invertible carrier rest transform`,
    );
  root.updateMatrix();
  root.matrix.premultiply(frame.invert());
  root.matrixAutoUpdate = false;
}

/*
 * The decoded-texture key of an image id as a node of `model` resolves it.
 */
function imageKey(model: IAutoMovieModel, asset: string): string {
  return (model.images ?? []).some(
    (image: IAutoMovieImage): boolean => image.id === asset,
  )
    ? `model:${model.id}:${asset}`
    : `asset:${asset}`;
}

/*
 * Decode the model's carried image or load the asset through the host.
 */
async function loadImage(
  model: IAutoMovieModel,
  layer: IAutoMovieSurfaceGraphicLayerImage,
  label: string,
  props: IAutoMovieRenderPrepareSurfaceGraphicsProps,
): Promise<THREE.Texture> {
  const carried: IAutoMovieImage | undefined = (model.images ?? []).find(
    (image: IAutoMovieImage): boolean => image.id === layer.asset,
  );
  if (carried === undefined && props.loadImage === undefined)
    throw new Error(
      `Surface graphic "${label}" image "${layer.asset}" is neither carried by model "${model.id}" nor loadable without an image loader`,
    );
  return carried !== undefined
    ? decodeImage(carried)
    : props.loadImage!(layer.asset);
}

/*
 * One feed layer's render target, its stand-in material and its mounted mesh.
 */
interface IFeed {
  /*
   * The target the camera's view is drawn into.
   */
  target: THREE.WebGLRenderTarget;

  /*
   * The graphic's background, shown in place of the feed inside any feed.
   */
  standIn: THREE.Material;

  /*
   * Id of the camera the feed shows.
   */
  camera: string;

  /*
   * The feed layer's mesh, wearing one material at a time.
   */
  mesh: THREE.Mesh<THREE.BufferGeometry, THREE.Material>;

  /*
   * The key group holding the mesh, visible while its key is in force.
   */
  group: THREE.Group;

  /*
   * The film response stage the feed draws through, made on its first use.
   */
  stage: AutoMovieRenderFilmResponseStage | null;
}

/*
 * The shader patch that decodes a feed's sampled picture from sRGB while
 * `encoded.value` is 1, because the film response stage writes its picture
 * encoded for a display, so the screen's white is the graphic's luminance. At 0
 * the target holds the scene's linear light and is read as it is.
 */
function decodeFeedPatch(
  encoded: IDecodeFeedPatchEncoded,
): IAutoMovieRenderMaterialShaderPatch {
  return {
    key: "automovie-surface-feed-decode",
    apply: (shader: IAutoMovieRenderMaterialShaderSource): void => {
      shader.uniforms.automovieFeedEncoded = encoded;
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          "#include <common>\nuniform float automovieFeedEncoded;",
        )
        .replace(
          "#include <map_fragment>",
          [
            "#ifdef USE_MAP",
            "  vec4 sampledDiffuseColor = texture2D( map, vMapUv );",
            "  if ( automovieFeedEncoded > 0.5 ) sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );",
            "  diffuseColor *= sampledDiffuseColor;",
            "#endif",
          ].join("\n"),
        );
    },
  };
}

interface IPrepareSurfaceGraphicsOwnedItem {
  dispose(): void;
}

interface IPrepareSurfaceGraphicsEncoded {
  value: number;
}

interface IPrepareSurfaceGraphicsRenderFeedsResponse {
  optics: IAutoMovieFilmOptics;
  seconds: number;
}

interface IDecodeFeedPatchEncoded {
  value: number;
}
