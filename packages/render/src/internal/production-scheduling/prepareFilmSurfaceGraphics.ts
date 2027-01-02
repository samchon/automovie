import type {
  IAutoMovieCompilerEnvironment,
  IAutoMovieConstraintError,
  IAutoMovieFilmOptics,
  IAutoMovieFilmView,
  IAutoMovieGeometryError,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieModel,
  IAutoMovieProductionReader,
  IAutoMovieSceneNode,
  IAutoMovieSequenceDisplay,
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
import { decodeImageBytes } from "../material-textures/decodeImageBytes";
import { restoreRenderModeState } from "../render-modes/restoreRenderModeState";
import { surfaceGraphicNodeName } from "../semantic-mask/surfaceGraphicNodeName";
import { createProjectAssetReader } from "../surface-graphics/createProjectAssetReader";
import { prepare } from "../surface-graphics/prepare";
import { isPerspectiveCamera } from "../three-kinds/isPerspectiveCamera";

const MAX_MOUNTED_ENTRIES: number = 16;
const EMPTY_DIAGNOSTICS: Pick<
  IAutoMovieInspectionDiagnostics,
  "findings" | "coverage"
> = { findings: [], coverage: [] };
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
  readonly propRoots: ReadonlyMap<string, THREE.Group>;
  readonly managedIndices: readonly number[];
  readonly diagnostics: Pick<
    IAutoMovieInspectionDiagnostics,
    "findings" | "coverage"
  >;
}

interface IActivePlacement {
  readonly seconds: number;
  readonly shot?: {
    readonly shot: string;
    readonly time: number;
    readonly entryId?: string;
  };
}

function projectSurfaceGraphicFindings(
  entryId: string,
  shotId: string,
  tracks: readonly IAutoMovieSurfaceGraphicTrack[],
  errors: readonly (IAutoMovieConstraintError | IAutoMovieGeometryError)[],
  warnings: readonly (IAutoMovieConstraintError | IAutoMovieGeometryError)[],
): Pick<IAutoMovieInspectionDiagnostics, "findings" | "coverage"> {
  if (errors.length === 0 && warnings.length === 0) return EMPTY_DIAGNOSTICS;
  const findings: IAutoMovieInspectionDiagnostics.IFinding[] = [];
  const coverage: IAutoMovieInspectionDiagnostics.ICoverage[] = [];
  const pushList = (
    list: readonly (IAutoMovieConstraintError | IAutoMovieGeometryError)[],
    category: "error" | "warning",
  ): void => {
    for (let i: number = 0; i < list.length; ++i) {
      const issue = list[i]!;
      const match: RegExpExecArray | null =
        /surfaceGraphics\[(\d+)\]/u.exec(issue.path);
      const track: IAutoMovieSurfaceGraphicTrack | undefined =
        match === null ? undefined : tracks[Number(match[1])];
      const paths: readonly string[] =
        track === undefined ? [shotId] : [track.node, track.surface];
      const key: string = JSON.stringify([
        entryId,
        shotId,
        category,
        issue.path,
        i,
      ]);
      findings.push({
        check: "surface-graphics",
        key,
        code: `${issue.domain}:${issue.kind}`,
        paths,
        category,
        blocks: false,
        confidence: "confirmed",
        message: issue.reason,
        witness: {},
      });
      coverage.push({
        check: "surface-graphics",
        key,
        paths,
        required: false,
        success: true,
      });
    }
  };
  pushList(errors, "error");
  pushList(warnings, "warning");
  return { findings, coverage };
}

/**
 * Automatic compiled-film surface-graphic runtime for `selectFilmSubject` (#8801).
 *
 * Mounts declared shot `surfaceGraphics` onto scene props on first visible shot
 * appearance (skipping surfaces a production already mounted manually), reads
 * the project fonts and images that the sequence records via Host
 * `/__automovie/asset`, which compares their bytes with the record, prepares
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
  const modelTokens: WeakMap<IAutoMovieModel, number> = new WeakMap();
  let nextModelToken: number = 0;
  const readAsset = createProjectAssetReader(props.reader.ledger);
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
  let lastDiagnostics: Pick<
    IAutoMovieInspectionDiagnostics,
    "findings" | "coverage"
  > = EMPTY_DIAGNOSTICS;
  let lastPlacement: IActivePlacement | null = null;
  let inNestedShotRender: boolean = false;
  let disposed: boolean = false;

  function tokenOfModel(model: IAutoMovieModel): number {
    let token: number | undefined = modelTokens.get(model);
    if (token === undefined) {
      token = ++nextModelToken;
      modelTokens.set(model, token);
    }
    return token;
  }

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
    lastDiagnostics = next?.diagnostics ?? EMPTY_DIAGNOSTICS;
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

  function disposeMount(mount: IMountedFilmGraphics): void {
    if (active === mount) setActive(null);
    mount.graphics.dispose();
    for (const root of mount.roots) ownedRoots.delete(root);
  }

  function evictExcessMounts(): void {
    while (mounts.size > MAX_MOUNTED_ENTRIES) {
      const oldestKey: string | undefined = mounts.keys().next().value;
      if (oldestKey === undefined) break;
      const evicted: IMountedFilmGraphics | undefined = mounts.get(oldestKey);
      mounts.delete(oldestKey);
      if (evicted === undefined) continue;
      disposeMount(evicted);
    }
  }

  function touchMount(key: string, mount: IMountedFilmGraphics): void {
    mounts.delete(key);
    mounts.set(key, mount);
  }

  function isWarmMountValid(mount: IMountedFilmGraphics): boolean {
    for (const [nodeId, expectedRoot] of mount.propRoots) {
      if (findPropRoot(mount.entryId, nodeId) !== expectedRoot) return false;
    }
    for (const root of mount.roots) {
      if (root.parent === null) return false;
    }
    return true;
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
    const restore = [
      (): void => {
        if (perspective !== null && savedAspect !== undefined) {
          perspective.aspect = savedAspect;
          perspective.updateProjectionMatrix();
        }
      },
      (): void => {
        if (savedPlacement.shot === undefined) props.placeAt(savedPlacement.seconds);
        else props.placeShot?.(
          savedPlacement.shot.shot,
          savedPlacement.shot.time,
          savedPlacement.seconds,
          savedPlacement.shot.entryId,
        );
      },
      (): void => { inNestedShotRender = false; },
    ];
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
    } catch (error) {
      restoreRenderModeState(restore, { error });
    }
    restoreRenderModeState(restore);
    return true;
  }

  // One empty observation rules out only that second. A fixed layout with
  // no display affordances cannot acquire a graphic at a later key.
  const emptyAt = new Map<string, number | null>();
  return {
    async ready(seconds, placed): Promise<void> {
      if (disposed) return;
      lastPlacement =
        placed === undefined ? { seconds } : { seconds, shot: placed };
      const span = props.playAt(seconds, placed);
      if (!span || fetchLayer === undefined) {
        setActive(null);
        return;
      }
      const { entryId } = span;
      const empty = emptyAt.get(entryId);
      if ((empty === null || Object.is(empty, seconds)) && !props.hasLayer?.(entryId, seconds)) {
        setActive(null);
        return;
      }
      const layerResult = fetchLayer(entryId, seconds);
      if (!layerResult.success || layerResult.value === null) {
        // A refused seek leaves the last successful empty placement reusable.
        setActive(null);
        return;
      }
      const view: IAutoMovieFilmView = layerResult.value.view;
      const surfaceGraphicsList = view.surfaceGraphics;
      if (!surfaceGraphicsList?.length) {
        const fixed = !(view.environmentChanges ?? Boolean(view.environment));
        // A fresh shared read can replace the models behind a fixed layout.
        const noDisplays = fixed && view.draws?.length > 0 &&
          view.draws.every(({ model }) => !model.affordances?.length);
        emptyAt.set(entryId, noDisplays ? null : seconds);
        setActive(null);
        return;
      }
      emptyAt.delete(entryId);

      // Ids may contain delimiters. A mounted key belongs to one retained
      // entry and its ordered choices of graphic tracks.
      const cacheKey = JSON.stringify([
        entryId, view.shotId, surfaceGraphicsList.map(({ node, surface, key }) => [node, surface, key]),
      ]);
      let mount: IMountedFilmGraphics | undefined = mounts.get(cacheKey);
      if (mount !== undefined && !isWarmMountValid(mount)) {
        mounts.delete(cacheKey);
        disposeMount(mount);
        mount = undefined;
      }

      if (mount === undefined) {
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
        const managedIndices: number[] = [];
        const propRoots: Map<string, THREE.Group> = new Map();
        for (let i: number = 0; i < surfaceGraphicsList.length; ++i) {
          const entry: IAutoMovieFilmView.IGraphic = surfaceGraphicsList[i]!;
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
          managedIndices.push(i);
          if (!propRoots.has(entry.node)) propRoots.set(entry.node, propRoot);
        }
        if (managedEntries.length === 0) {
          setActive(null);
          return;
        }

        // Identity-safe model keys: distinct scoped models sharing draw.model.id never alias (#8995).
        const modelsByObject: Map<
          IAutoMovieModel,
          { readonly id: string; readonly model: IAutoMovieModel }
        > = new Map();
        const usedModelIds: Set<string> = new Set();
        const nodes: IAutoMovieSceneNode[] = [];
        const propObjects: Map<string, IAutoMovieRenderModelObject> = new Map();
        const tracks: IAutoMovieSurfaceGraphicTrack[] = [];

        for (const entry of managedEntries) {
          const draw: IAutoMovieCompilerEnvironment.IDraw =
            drawsByPlacement.get(entry.node)!;
          let registered = modelsByObject.get(draw.model);
          if (registered === undefined) {
            const uniqueId: string = usedModelIds.has(draw.model.id)
              ? `${draw.model.id}#${tokenOfModel(draw.model)}`
              : draw.model.id;
            usedModelIds.add(uniqueId);
            registered = {
              id: uniqueId,
              model:
                uniqueId === draw.model.id
                  ? draw.model
                  : { ...draw.model, id: uniqueId },
            };
            modelsByObject.set(draw.model, registered);
          }
          if (!propObjects.has(entry.node)) {
            const propRoot: THREE.Group | undefined = propRoots.get(entry.node);
            if (propRoot !== undefined) {
              propObjects.set(entry.node, buildModelObject(propRoot));
              nodes.push({
                id: entry.node,
                model: registered.id,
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

        const prepared = await prepare({
          shot: {
            id: view.shotId,
            surfaceGraphics: tracks,
            fonts: view.fonts ?? [],
          },
          scene: { nodes },
          models: [...modelsByObject.values()].map((item) => item.model),
          resolveNode: (node: string): IAutoMovieRenderModelObject | undefined =>
            propObjects.get(node),
          readFontAsset: readAsset,
          loadImage: async (asset: string): Promise<THREE.Texture> =>
            props.loadImage
              ? props.loadImage(view.shotId, asset)
              : decodeImageBytes(asset, await readAsset(asset)),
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
        const diagnostics = projectSurfaceGraphicFindings(
          entryId,
          view.shotId,
          tracks,
          prepared.success ? [] : prepared.errors,
          prepared.warnings ?? [],
        );
        if (prepared.value === null) {
          setActive(null);
          lastDiagnostics = diagnostics;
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
          propRoots,
          managedIndices,
          diagnostics,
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
        surfaceGraphics: mount.managedIndices.map(
          (index: number): IAutoMovieFilmView.IGraphic => ({
            ...surfaceGraphicsList[index]!,
            key: 0,
          }),
        ),
      });
      await mount.graphics.ready?.(props.camera, 0);
      if (disposed) setActive(null);
    },
    diagnostics(): Pick<
      IAutoMovieInspectionDiagnostics,
      "findings" | "coverage"
    > {
      return lastDiagnostics;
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
      lastDiagnostics = EMPTY_DIAGNOSTICS;
      lastPlacement = null;
      emptyAt.clear();
      const releases: (() => void)[] = [];
      for (const mount of mounts.values())
        releases.push(() => mount.graphics.dispose());
      mounts.clear();
      ownedRoots.clear();
      for (const stage of shotStages.values())
        releases.push(() => disposeFilmResponseStage(stage));
      shotStages.clear();
      restoreRenderModeState(releases);
    },
  };
}

export namespace prepareFilmSurfaceGraphics {
  /** Inputs for mounting and driving compiled Film surface graphics on a subject. */
  export interface IProps {
    readonly reader: IAutoMovieProductionReader;
    /** A wrapper over a verified project image owned by the film mount. */
    readonly loadImage?: (shot: string, asset: string) => Promise<THREE.Texture>;
    readonly scene: THREE.Scene;
    readonly camera: THREE.Camera;
    readonly playAt: (
      seconds: number,
      placed?: {
        readonly shot: string;
        readonly time: number;
        readonly entryId?: string;
      },
    ) => IAutoMovieSequenceDisplay.ISpan | null;
    readonly placeAt: (seconds: number) => void;
    /** A fresh placement or crowd read takes precedence over an earlier empty view. */
    readonly hasLayer?: (entryId: string, seconds: number) => boolean;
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
    diagnostics(): Pick<
      IAutoMovieInspectionDiagnostics,
      "findings" | "coverage"
    >;
    readonly step: IAutoMovieRenderDrawScene.IPlacedStep;
    dispose(): void;
  }
}
