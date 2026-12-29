import type {
  IAutoMovieCompilerEnvironment,
  IAutoMovieFilmOptics,
  IAutoMovieFilmView,
  IAutoMovieModel,
  IAutoMovieProductionReader,
  IAutoMovieSceneNode,
  IAutoMovieSurfaceGraphicTrack,
  IAutoMovieTransform,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import { AutoMovieRenderInspectionEffect } from "../../scene/inspection/AutoMovieRenderInspectionEffect";
import type { IAutoMovieRenderFilmResponseRenderer } from "../../scene/lighting/IAutoMovieRenderFilmResponseRenderer";
import type { IAutoMovieRenderSurfaceGraphicsObject } from "../../scene/material/IAutoMovieRenderSurfaceGraphicsObject";
import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import type { IFilmResponseStage } from "../film-compositing/IFilmResponseStage";
import { createFilmResponseStage } from "../film-compositing/createFilmResponseStage";
import { disposeFilmResponseStage } from "../film-compositing/disposeFilmResponseStage";
import { drawFilmResponseStage } from "../film-compositing/drawFilmResponseStage";
import { surfaceGraphicNodeName } from "../semantic-mask/surfaceGraphicNodeName";
import { prepare as prepareSurfaceGraphics } from "../surface-graphics/prepare";
import { isPerspectiveCamera } from "../three-kinds/isPerspectiveCamera";

const MAX_MOUNTED_ENTRIES: number = 16;
const IDENTITY_TRANSFORM: IAutoMovieTransform = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
};

interface IMountedFilmGraphics {
  readonly key: string;
  readonly entryId: string;
  readonly shotId: string;
  readonly graphics: IAutoMovieRenderSurfaceGraphicsObject;
  readonly roots: readonly THREE.Object3D[];
}

interface IActivePlacement {
  readonly seconds: number;
  readonly shot?: {
    readonly shot: string;
    readonly time: number;
    readonly entryId?: string;
  };
}

/**
 * Automatic compiled-film surface-graphic runtime for `selectFilmSubject` (#8801).
 *
 * Mounts declared shot `surfaceGraphics` onto scene props on first visible shot
 * appearance (skipping surfaces a production already mounted manually), prepares
 * visible moving-footage assets lazily via Host `/__automovie/footage` and
 * `@automovie/exchange`, and renders visible `"shot"` screen layers through the
 * film's real `seekShot` placement with depth-1 nested background suppression.
 */
export function prepareFilmSurfaceGraphics(
  props: prepareFilmSurfaceGraphics.IProps,
): prepareFilmSurfaceGraphics.IHandle {
  const mounts: Map<string, IMountedFilmGraphics> = new Map();
  const ownedRoots: Set<THREE.Object3D> = new Set();
  const shotStages: Map<string, IFilmResponseStage> = new Map();
  const noGraphicsEntries: Set<string> = new Set();
  const fetchLayer:
    | ((
        entryId: string,
        seconds: number,
      ) => ReturnType<IAutoMovieProductionReader["layer"]>)
    | undefined =
    props.readLayer ??
    (typeof props.reader.layer === "function"
      ? (entryId: string, seconds: number) =>
          props.reader.layer(entryId, seconds)
      : undefined);
  let active: IMountedFilmGraphics | null = null;
  let lastPlacement: IActivePlacement | null = null;
  let inNestedShotRender: boolean = false;
  let disposed: boolean = false;

  function findPropRoot(
    entryId: string,
    nodeId: string,
  ): THREE.Group | undefined {
    const entryRoot: THREE.Object3D | undefined = props.scene.getObjectByName(
      `environment:draw-groups:${entryId}`,
    );
    const hit: THREE.Object3D | undefined =
      entryRoot?.getObjectByName(nodeId) ?? props.scene.getObjectByName(nodeId);
    if (hit === undefined) return undefined;
    if (hit instanceof THREE.Group) return hit;
    return undefined;
  }

  function setActive(next: IMountedFilmGraphics | null): void {
    if (active !== null && active !== next) {
      for (const root of active.roots) root.visible = false;
    }
    active = next;
    if (next !== null) {
      for (const root of next.roots) root.visible = true;
    }
  }

  function hasExternalGraphicRoot(
    propRoot: THREE.Object3D,
    nodeId: string,
    surfaceId: string,
  ): boolean {
    const label: string = surfaceGraphicNodeName(nodeId, surfaceId);
    let external: boolean = false;
    propRoot.traverse((child: THREE.Object3D): void => {
      if (!external && child.name === label && !ownedRoots.has(child)) {
        external = true;
      }
    });
    return external;
  }

  function buildModelObject(propRoot: THREE.Group): IAutoMovieRenderModelObject {
    const parts: Map<string, THREE.Object3D> = new Map();
    propRoot.traverse((child: THREE.Object3D): void => {
      if (child !== propRoot && child.name.length > 0 && !parts.has(child.name)) {
        parts.set(child.name, child);
      }
    });
    return {
      object: propRoot,
      bones: new Map(),
      parts,
    };
  }

  function evictExcessMounts(): void {
    while (mounts.size > MAX_MOUNTED_ENTRIES) {
      const oldestKey: string | undefined = mounts.keys().next().value;
      if (oldestKey === undefined) break;
      const evicted: IMountedFilmGraphics | undefined = mounts.get(oldestKey);
      mounts.delete(oldestKey);
      if (evicted === undefined) continue;
      if (active === evicted) setActive(null);
      evicted.graphics.dispose();
      for (const root of evicted.roots) ownedRoots.delete(root);
    }
  }

  function touchMount(key: string, mount: IMountedFilmGraphics): void {
    mounts.delete(key);
    mounts.set(key, mount);
  }

  function resolveFeedCamera(id: string): THREE.Camera | undefined {
    const obj: THREE.Object3D | undefined = props.scene.getObjectByName(id);
    return obj instanceof THREE.Camera ? obj : undefined;
  }

  function renderNestedShotLayer(request: {
    readonly shot: string;
    readonly sourceSecond: number;
    readonly target: THREE.WebGLRenderTarget;
    readonly renderer: IAutoMovieRenderFilmResponseRenderer;
    readonly response?: IAutoMovieRenderSurfaceGraphicsObject.IResponsePass;
    readonly depth: number;
  }): boolean {
    if (
      disposed ||
      inNestedShotRender ||
      props.placeNestedShot === undefined ||
      lastPlacement === null
    ) {
      return false;
    }
    inNestedShotRender = true;
    const savedPlacement: IActivePlacement = lastPlacement;
    const perspective: THREE.PerspectiveCamera | null = isPerspectiveCamera(
      props.camera,
    )
      ? props.camera
      : null;
    const savedAspect: number | undefined = perspective?.aspect;
    try {
      props.placeNestedShot!(
        request.shot,
        request.sourceSecond,
        savedPlacement.seconds,
      );
      // Depth-1 enforcement: every mounted dynamic screen inside the shown shot
      // draws its graphic background only with zero nested renders or decodes.
      for (const mount of mounts.values()) {
        mount.graphics.renderFeeds(
          request.renderer,
          props.scene,
          resolveFeedCamera,
          undefined,
          undefined,
          request.depth,
        );
      }
      if (perspective !== null) {
        perspective.aspect = request.target.width / request.target.height;
        perspective.updateProjectionMatrix();
      }
      if (request.response === undefined) {
        request.renderer.render(props.scene, props.camera);
      } else {
        let stage: IFilmResponseStage | undefined = shotStages.get(request.shot);
        if (stage === undefined) {
          stage = createFilmResponseStage();
          shotStages.set(request.shot, stage);
        }
        drawFilmResponseStage(stage, {
          renderer: request.renderer,
          scene: props.scene,
          camera: props.camera,
          optics: request.response.optics,
          seconds: request.response.seconds,
          width: request.target.width,
          height: request.target.height,
        });
      }
      return true;
    } finally {
      if (perspective !== null && savedAspect !== undefined) {
        perspective.aspect = savedAspect;
        perspective.updateProjectionMatrix();
      }
      if (savedPlacement.shot === undefined) {
        props.placeAt(savedPlacement.seconds);
      } else {
        props.placeShot?.(
          savedPlacement.shot.shot,
          savedPlacement.shot.time,
          savedPlacement.seconds,
          savedPlacement.shot.entryId,
        );
      }
      inNestedShotRender = false;
    }
  }

  return {
    async ready(seconds, placed): Promise<void> {
      if (disposed) return;
      lastPlacement =
        placed === undefined ? { seconds } : { seconds, shot: placed };
      const entryId: string | null = props.playAt(seconds, placed)?.entryId ?? null;
      if (
        entryId === null ||
        fetchLayer === undefined ||
        noGraphicsEntries.has(entryId)
      ) {
        setActive(null);
        return;
      }
      const layerResult = fetchLayer(entryId, seconds);
      if (!layerResult.success || layerResult.value === null) {
        setActive(null);
        return;
      }
      const view: IAutoMovieFilmView = layerResult.value.view;
      if (view.surfaceGraphics === undefined) {
        noGraphicsEntries.add(entryId);
        setActive(null);
        return;
      }
      const surfaceGraphicsList: readonly IAutoMovieFilmView.IGraphic[] =
        view.surfaceGraphics;
      if (surfaceGraphicsList.length === 0) {
        setActive(null);
        return;
      }

      const drawsByPlacement: Map<string, IAutoMovieCompilerEnvironment.IDraw> =
        new Map(
          (view.draws ?? []).map(
            (
              draw: IAutoMovieCompilerEnvironment.IDraw,
            ): [string, IAutoMovieCompilerEnvironment.IDraw] => [
              draw.placement,
              draw,
            ],
          ),
        );

      const managedEntries: IAutoMovieFilmView.IGraphic[] = [];
      for (const entry of surfaceGraphicsList) {
        const propRoot: THREE.Group | undefined = findPropRoot(
          entryId,
          entry.node,
        );
        if (propRoot === undefined) continue;
        if (hasExternalGraphicRoot(propRoot, entry.node, entry.surface)) {
          continue;
        }
        if (!drawsByPlacement.has(entry.node)) continue;
        managedEntries.push(entry);
      }
      if (managedEntries.length === 0) {
        setActive(null);
        return;
      }

      const signature: string = managedEntries
        .map(
          (entry: IAutoMovieFilmView.IGraphic): string =>
            `${entry.node}/${entry.surface}@${entry.key}`,
        )
        .join("|");
      const cacheKey: string = `${entryId}::${view.shotId}::${signature}`;
      let mount: IMountedFilmGraphics | undefined = mounts.get(cacheKey);

      if (mount === undefined) {
        const modelsById: Map<string, IAutoMovieModel> = new Map();
        const nodes: IAutoMovieSceneNode[] = [];
        const propObjects: Map<string, IAutoMovieRenderModelObject> = new Map();
        const tracks: IAutoMovieSurfaceGraphicTrack[] = [];

        for (const entry of managedEntries) {
          const draw: IAutoMovieCompilerEnvironment.IDraw =
            drawsByPlacement.get(entry.node)!;
          if (!modelsById.has(draw.model.id)) {
            modelsById.set(draw.model.id, draw.model);
          }
          if (!propObjects.has(entry.node)) {
            const propRoot: THREE.Group | undefined = findPropRoot(
              entryId,
              entry.node,
            );
            if (propRoot !== undefined) {
              propObjects.set(entry.node, buildModelObject(propRoot));
              nodes.push({
                id: entry.node,
                model: draw.model.id,
                transform: IDENTITY_TRANSFORM,
                motion: null,
                pose: null,
              });
            }
          }
          tracks.push({
            node: entry.node,
            surface: entry.surface,
            keys: [{ time: 0, graphic: entry.graphic }],
          });
        }

        const existingBefore: Set<THREE.Object3D> = new Set();
        for (const propObj of propObjects.values()) {
          propObj.object.traverse((child: THREE.Object3D): void => {
            existingBefore.add(child);
          });
        }

        const prepared = await prepareSurfaceGraphics({
          shot: {
            id: view.shotId,
            surfaceGraphics: tracks,
            fonts: view.fonts ?? [],
          },
          scene: { nodes },
          models: [...modelsById.values()],
          resolveNode: (node: string): IAutoMovieRenderModelObject | undefined =>
            propObjects.get(node),
          ...(props.readFootageAsset === undefined
            ? {}
            : { readFootageAsset: props.readFootageAsset }),
          ...(props.placeNestedShot === undefined
            ? {}
            : { renderShotLayer: renderNestedShotLayer }),
        });
        if (disposed) {
          prepared.value?.dispose();
          return;
        }
        if (prepared.value === null) {
          setActive(null);
          return;
        }
        const roots: THREE.Object3D[] = [];
        const expectedLabels: Set<string> = new Set(
          managedEntries.map((entry: IAutoMovieFilmView.IGraphic): string =>
            surfaceGraphicNodeName(entry.node, entry.surface),
          ),
        );
        for (const propObj of propObjects.values()) {
          propObj.object.traverse((child: THREE.Object3D): void => {
            if (
              !existingBefore.has(child) &&
              expectedLabels.has(child.name) &&
              !ownedRoots.has(child)
            ) {
              ownedRoots.add(child);
              roots.push(child);
            }
          });
        }
        mount = {
          key: cacheKey,
          entryId,
          shotId: view.shotId,
          graphics: prepared.value,
          roots,
        };
        touchMount(cacheKey, mount);
        evictExcessMounts();
      } else {
        touchMount(cacheKey, mount);
      }

      if (disposed) return;
      setActive(mount);
      mount.graphics.apply({
        shotId: view.shotId,
        shotSecond: view.shotSecond,
        surfaceGraphics: managedEntries.map(
          (entry: IAutoMovieFilmView.IGraphic): IAutoMovieFilmView.IGraphic => ({
            ...entry,
            key: 0,
          }),
        ),
      });
      await mount.graphics.ready?.(props.camera, 0);
      if (disposed) setActive(null);
    },
    step: {
      id: "film-surface-graphics",
      phase: "prepare",
      disturbedBy: AutoMovieRenderInspectionEffect.APPEARANCE,
      run: (renderer: THREE.WebGLRenderer, seconds: number): void => {
        if (disposed || active === null || inNestedShotRender) return;
        const optics: IAutoMovieFilmOptics | undefined = props.optics?.(seconds);
        active.graphics.renderFeeds(
          renderer,
          props.scene,
          resolveFeedCamera,
          optics === undefined ? undefined : { optics, seconds },
          props.camera,
          0,
        );
      },
    },
    dispose(): void {
      if (disposed) return;
      disposed = true;
      active = null;
      lastPlacement = null;
      for (const mount of mounts.values()) {
        mount.graphics.dispose();
      }
      mounts.clear();
      ownedRoots.clear();
      noGraphicsEntries.clear();
      for (const stage of shotStages.values()) {
        disposeFilmResponseStage(stage);
      }
      shotStages.clear();
    },
  };
}

export namespace prepareFilmSurfaceGraphics {
  /** Inputs for mounting and driving compiled Film surface graphics on a subject. */
  export interface IProps {
    readonly reader: IAutoMovieProductionReader;
    readonly scene: THREE.Scene;
    readonly camera: THREE.Camera;
    readonly playAt: (
      seconds: number,
      placed?: {
        readonly shot: string;
        readonly time: number;
        readonly entryId?: string;
      },
    ) => { readonly entryId: string } | null | undefined;
    readonly placeAt: (seconds: number) => void;
    readonly readLayer?: (
      entryId: string,
      seconds: number,
    ) => ReturnType<IAutoMovieProductionReader["layer"]>;
    readonly placeShot?: (
      shot: string,
      time: number,
      seconds: number,
      entryId?: string,
    ) => void;
    readonly placeNestedShot?: (
      shot: string,
      time: number,
      seconds: number,
    ) => void;
    readonly optics?: (seconds: number) => IAutoMovieFilmOptics;
    readonly readFootageAsset?: (asset: string) => Promise<Uint8Array | null>;
  }

  /** Runtime handle bound into `selectFilmSubject`. */
  export interface IHandle {
    ready(
      seconds: number,
      placed?: {
        readonly shot: string;
        readonly time: number;
        readonly entryId?: string;
      },
    ): Promise<void>;
    readonly step: IAutoMovieRenderDrawScene.IPlacedStep;
    dispose(): void;
  }
}
