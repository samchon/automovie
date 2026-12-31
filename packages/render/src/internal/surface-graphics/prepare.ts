import {
  AutoMovieGeometryAffordanceArticulation,
  AutoMovieGeometryRenderTexture,
} from "@automovie/geometry";
import type {
  IAutoMovieConstraintError,
  IAutoMovieFilmOptics,
  IAutoMovieFilmView,
  IAutoMovieFont,
  IAutoMovieGeometryError,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieModelPlace,
  IAutoMovieResult,
  IAutoMovieSurfaceGraphicLayerFeed,
  IAutoMovieSurfaceGraphicLayerFootage,
  IAutoMovieSurfaceGraphicLayerImage,
  IAutoMovieSurfaceGraphicLayerShot,
  IAutoMovieSurfaceGraphicTrack,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderFilmResponseRenderer } from "../../scene/lighting/IAutoMovieRenderFilmResponseRenderer";
import type { IAutoMovieRenderPrepareSurfaceGraphicsProps } from "../../scene/material/IAutoMovieRenderPrepareSurfaceGraphicsProps";
import type { IAutoMovieRenderSurfaceGraphicsObject } from "../../scene/material/IAutoMovieRenderSurfaceGraphicsObject";
import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import { surfaceGraphicNodeName } from "../semantic-mask/surfaceGraphicNodeName";
import type { IDrawFault } from "../draw-faults/IDrawFault";
import { clearDrawFaults } from "../draw-faults/clearDrawFaults";
import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { setDrawFault } from "../draw-faults/setDrawFault";
import { keepShadows } from "../environment-lighting/keepShadows";
import { createFilmResponseStage } from "../film-compositing/createFilmResponseStage";
import { disposeFilmResponseStage } from "../film-compositing/disposeFilmResponseStage";
import { drawFilmResponseStage } from "../film-compositing/drawFilmResponseStage";
import { decodeFontSources } from "../font-decoding/decodeFontSources";
import { loadBrowserFonts } from "../font-decoding/loadBrowserFonts";
import { addReadableVertexPatch } from "../material-textures/addReadableVertexPatch";
import { assignTextureColorSpace } from "../material-textures/assignTextureColorSpace";
import { isPerspectiveCamera } from "../three-kinds/isPerspectiveCamera";
import type { ISurfaceGraphicFeed } from "./ISurfaceGraphicFeed";
import type { ISurfaceGraphicResource } from "./ISurfaceGraphicResource";
import type { ISurfaceGraphicSheet } from "./ISurfaceGraphicSheet";
import type { ISurfaceClip } from "./ISurfaceClip";
import { SURFACE_GRAPHIC_KEY } from "./SURFACE_GRAPHIC_KEY";
import { SURFACE_GRAPHIC_OFFSET } from "./SURFACE_GRAPHIC_OFFSET";
import { bindSurfaceGraphicReadingFrame } from "./bindSurfaceGraphicReadingFrame";
import { createFootageFrameSource } from "./createFootageFrameSource";
import { cutSurfaceOutline } from "./cutSurfaceOutline";
import { prepareScreenMediaLayer } from "./prepareScreenMediaLayer";
import { prepareSurfaceClip } from "./prepareSurfaceClip";
import { buildSurfaceGraphicKey } from "./buildSurfaceGraphicKey";
import { prepareSharedGraphicLayers } from "./prepareSharedGraphicLayers";
import { createSurfaceGraphicMaterial } from "./createSurfaceGraphicMaterial";
import { decodeSurfaceFeedPatch } from "./decodeSurfaceFeedPatch";
import { findSeen } from "./findSeen";
import { followSurfaceGraphic } from "./followSurfaceGraphic";
import { loadSurfaceGraphicImage } from "./loadSurfaceGraphicImage";
import { readSurfaceRelief } from "./readSurfaceRelief";
import { shareText } from "./shareText";
import { surfaceGraphicImageKey } from "./surfaceGraphicImageKey";

/**
 * Mount the graphics of one shot and prepare their key playback.
 *
 * Each track mounts a named group on its surface, laid on the triangles the
 * prop draws there, or in the plane of the declared frame where the prop does not
 * carry the whole face. A
 * fixed surface rides the mounted model root. An articulated surface rides
 * its built rigid part, keeping the authored model-rest reading frame even
 * when that part is already posed. On a surface that bends, such as a shirt, the
 * graphic bends with it.
 *
 * Each root holds one group per key, clipped to a declared outline. Use the
 * returned `apply` to select the key at a shot-local second. Each placed prop
 * keeps its own key state.
 *
 * Listed fonts decode before graphics are built. The browser holds those of a
 * text whose letters it has to shape until the shot retires. Text with no font
 * uses the system UI font, with a warning that another host may draw other
 * letters. Images carried by the model decode from their PNG bytes.
 * Other images use the supplied loader. Textures use sRGB and start with the
 * image's top row at the face's top.
 *
 * @param props The shot, scene, model registry and mounted model lookup.
 * @returns A shot-owned graphics handle. Dispose it when the shot retires.
 * What is missing or does not fit gives a finding beside the handle, which holds
 * everything else: a track without its prop or surface is left out, and so is an
 * image that cannot be read; a longer feed is drawn with fewer pixels, and a
 * graphic without its moving part stands on the prop. While it plays, a surface
 * whose key is unknown shows nothing and a feed without its camera keeps its last
 * picture, each with a fault on its object.
 */
export async function prepare(
  props: IAutoMovieRenderPrepareSurfaceGraphicsProps,
): Promise<IAutoMovieResult<IAutoMovieRenderSurfaceGraphicsObject, IAutoMovieConstraintError | IAutoMovieGeometryError, IAutoMovieRenderSurfaceGraphicsObject | null>> {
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
  const owned: ISurfaceGraphicResource[] = [];
  const textures: Map<string, THREE.Texture> = new Map();
  const roots: THREE.Group[] = [];
  const keyGroups: THREE.Group[][] = [];
  const placeShared: (((group: THREE.Group) => void) | undefined)[] = [];
  const activeTracks: IAutoMovieSurfaceGraphicTrack[] = [];
  const feeds: ISurfaceGraphicFeed[] = [];
  interface ISurfaceGraphicShotMedia {
    readonly trackIndex: number;
    readonly keyIndex: number;
    readonly keyTime: number;
    readonly layerIndex: number;
    readonly layer: IAutoMovieSurfaceGraphicLayerShot;
    readonly target: THREE.WebGLRenderTarget;
    readonly standIn: THREE.Material;
    readonly darkMaterial: THREE.Material;
    meshes: THREE.Mesh<THREE.BufferGeometry, THREE.Material>[];
    liveMaterials: THREE.Material[];
    group: THREE.Group;
    controller: ReturnType<typeof prepareScreenMediaLayer<boolean>> | null;
  }
  interface ISurfaceGraphicFootageMedia {
    readonly trackIndex: number;
    readonly keyIndex: number;
    readonly keyTime: number;
    readonly layerIndex: number;
    readonly layer: IAutoMovieSurfaceGraphicLayerFootage;
    readonly standIn: THREE.Material;
    readonly darkMaterial: THREE.Material;
    meshes: THREE.Mesh<THREE.BufferGeometry, THREE.Material>[];
    liveMaterials: THREE.Material[];
    group: THREE.Group;
    controller: ReturnType<typeof prepareScreenMediaLayer<THREE.Texture>> | null;
  }
  const shotMedias: ISurfaceGraphicShotMedia[] = [];
  const footageMedias: ISurfaceGraphicFootageMedia[] = [];
  const errors: (IAutoMovieConstraintError | IAutoMovieGeometryError)[] = [];
  const warnings: (IAutoMovieConstraintError | IAutoMovieGeometryError)[] = [];

  // Whether the feed targets hold display-encoded pictures from the film
  // response stage, which their materials decode, or plain linear light.
  const encoded: THREE.IUniform<number> = { value: 0 };
  let footageSource: createFootageFrameSource.IHandle | null = null;
  function release(): void {
    footageSource?.dispose();
    footageSource = null;
    for (const root of roots) root.removeFromParent();
    for (const resource of owned) resource.dispose();
    for (const texture of textures.values()) texture.dispose();
    for (const feed of feeds) {
      feed.target.dispose();
      feed.standIn.dispose();
      if (feed.stage !== null) disposeFilmResponseStage(feed.stage);
    }
    for (const shotMedia of shotMedias) {
      shotMedia.controller?.dispose();
      shotMedia.target.dispose();
      shotMedia.standIn.dispose();
      shotMedia.darkMaterial.dispose();
    }
    for (const footageMedia of footageMedias) {
      footageMedia.controller?.dispose();
      footageMedia.standIn.dispose();
      footageMedia.darkMaterial.dispose();
    }
  }

  try {
    const files: Map<string, Uint8Array> = new Map();
    const words: string = tracks
      .flatMap(({ keys }) => keys)
      .flatMap(({ graphic }) => graphic.layers)
      .map((layer): string => (layer.kind === "text" ? layer.text : ""))
      .join("\n");
    const decoded: Awaited<ReturnType<typeof decodeFontSources>> = await decodeFontSources(
      {
        sources: props.shot.fonts ?? [],
        // A layout sets letters with their marks composed or apart.
        characters: words + words.normalize("NFC") + words.normalize("NFD"),
        ...(props.readFontAsset === undefined ? {} : { readAsset: props.readFontAsset }),
      },
      files,
    );
    if (!decoded.success) errors.push(...decoded.errors);
    const fonts: Map<string, IAutoMovieFont> = decoded.value ?? new Map();
    const text: ReturnType<typeof shareText> = shareText();
    const shaped: Set<string> = new Set();
    for (const { graphic } of tracks.flatMap(({ keys }) => keys))
      for (const layer of graphic.layers)
        if (
          layer.kind === "text" &&
          layer.font !== undefined &&
          text.needsShaping(layer.text)
        )
          for (const id of [layer.font, ...(layer.fallbacks ?? [])])
            shaped.add(id);
    const { families, errors: untaken }: Awaited<ReturnType<typeof loadBrowserFonts>> =
      await loadBrowserFonts({
        ids: shaped,
        files,
        sources: props.shot.fonts ?? [],
        owned,
      });
    errors.push(...untaken);
    for (const [trackIndex, track] of tracks.entries()) {
      const path: string = `$input.shot.surfaceGraphics[${trackIndex}]`;
      function tell(
        field: string,
        value: unknown,
        expected: string,
        reason: string,
        fix: string,
        kind: "type" | "range" = "type",
      ): void {
        errors.push({
          domain: "constraint",
          kind,
          severity: "error",
          path: `${path}.${field}`,
          value,
          expected,
          reason,
          fix,
        });
      }
      const label: string = surfaceGraphicNodeName(track.node, track.surface);
      const model: IAutoMovieModel | undefined = models.get(
        modelOfNode.get(track.node) ?? "",
      );
      const object: IAutoMovieRenderModelObject | undefined = props.resolveNode(
        track.node,
      );
      const surface: IAutoMovieModelPlace | undefined = (
        model?.affordances ?? []
      ).find(
        (entry: IAutoMovieModelPlace): boolean => entry.id === track.surface,
      );
      if (model === undefined) {
        tell(
          "node",
          track.node,
          "A scene node naming a declared model",
          `Surface graphic "${label}" has no declared prop model`,
          "Name a staged model that carries the graphic's reading surface.",
        );
        continue;
      }
      if (object === undefined) {
        tell(
          "node",
          track.node,
          "A scene node whose model is mounted.",
          `Surface graphic "${label}" has no mounted prop model`,
          "Mount the prop before its graphics.",
        );
        continue;
      }
      if (
        surface === undefined ||
        (surface.width ?? 0) <= 0 ||
        (surface.depth ?? 0) <= 0
      ) {
        tell(
          "surface",
          track.surface,
          "A model surface with a positive width and depth.",
          `Surface graphic "${label}" names no contact with a width and a depth on model "${model.id}"`,
          "Name a sized surface on the intended prop model.",
        );
        continue;
      }

      const carrier: IAutoMovieModelPart | undefined =
        AutoMovieGeometryAffordanceArticulation.surfaceCarrier(
          surface,
          model.affordances,
          model.parts,
        );
      const rigid: THREE.Object3D | undefined = carrier &&
        object.parts.get(carrier.id);
      if (surface.rides !== undefined && rigid === undefined)
        tell("surface", track.surface, "A surface on a part that is built and moves.",
          `Surface graphic "${label}" stands on its prop, because the articulation "${surface.rides}" has no built rigid carrier`,
          "Name a built part in the articulation.");
      const parent: THREE.Object3D = surface.rides === undefined
        ? object.object
        : (rigid ?? object.object);

      /** The raster of a feed or shot screen, no longer than the renderer stores. */
      const edge: number = props.capabilities?.textureEdge ?? Infinity;
      function rasterOf(
        layer: Pick<IAutoMovieSurfaceGraphicLayerFeed, "pixels" | "width" | "height">,
      ): { readonly width: number; readonly height: number; readonly long: number } {
        const wide: number = AutoMovieGeometryRenderTexture.autoMovieSurfaceFeedWidth(
          layer,
          surface!.width!,
          surface!.depth!,
        );
        const long: number = Math.max(layer.pixels, wide);
        const share: number = long > edge ? edge / long : 1;
        return {
          width: Math.max(1, Math.floor(wide * share)),
          height: Math.max(1, Math.floor(layer.pixels * share)),
          long,
        };
      }
      for (const [keyIndex, key] of track.keys.entries())
        for (const [layerIndex, layer] of key.graphic.layers.entries()) {
          if (layer.kind !== "feed" && layer.kind !== "shot") continue;
          const { height, long } = rasterOf(layer);
          if (long > edge)
            tell(`keys[${keyIndex}].graphic.layers[${layerIndex}].pixels`, layer.pixels,
              `A raster of at most ${edge} pixels on its longer side.`,
              `Surface graphic "${label}" feeds a raster of ${long} pixels, longer than this renderer stores, and is drawn with ${height} instead of ${layer.pixels}`,
              "Lower the feed's `pixels`, or draw with a renderer that stores longer textures.", "range");
        }

      // Decode each distinct image the track's layers name, model-scoped for
      // carried images, path-scoped for project assets.
      const images: Map<string, IAutoMovieSurfaceGraphicLayerImage> = new Map();
      for (const key of track.keys)
        for (const layer of key.graphic.layers) {
          if (layer.kind !== "image") continue;
          const id: string = surfaceGraphicImageKey(model, layer.asset);
          if (!textures.has(id) && !images.has(id)) images.set(id, layer);
        }
      const faults: IDrawFault[] = [];
      for (const [id, layer] of images) {
        let texture: THREE.Texture;
        try {
          texture = await loadSurfaceGraphicImage(model, layer, label, props);
        } catch (error) {
          tell(
            "keys",
            layer.asset,
            "An image that can be read.",
            `Surface graphic "${label}" leaves out the image "${layer.asset}": ${error instanceof Error ? error.message : String(error)}`,
            "Carry the image in the model, or restore the project file that its asset record states.",
          );
          continue;
        }
        textures.set(id, texture);
        faults.push(...readDrawFaults(texture));
        // Surface images are sRGB with their first row at v = 0.
        assignTextureColorSpace(texture, THREE.SRGBColorSpace);
        texture.flipY = false;
        texture.needsUpdate = true;
      }

      const root: THREE.Group = new THREE.Group();
      root.name = label;
      root.userData[SURFACE_GRAPHIC_KEY] = true;
      for (const fault of faults) setDrawFault(root, fault);
      const { translation, rotation }: typeof surface.frame = surface.frame;
      root.position.set(translation.x, translation.y, translation.z);
      root.quaternion.set(rotation.x, rotation.y, rotation.z, rotation.w);
      if (carrier !== undefined && carrier.transform !== null && (surface.rides === undefined ||
        rigid !== undefined) &&
          !bindSurfaceGraphicReadingFrame(root, carrier.transform))
        tell("surface", track.surface, "A surface on a part with an extent along every axis.",
          `Surface graphic "${label}" rides the part "${carrier.id}", whose scale of 0 leaves no place for it`,
          "Give the part a scale that is not 0.");
      parent.add(root);
      roots.push(root);
      const unread: Set<string> = new Set();
      const outline: ISurfaceClip | undefined = surface.outline === undefined
        ? undefined
        : prepareSurfaceClip(cutSurfaceOutline(surface.outline));
      const batches: ISurfaceClip[] = [];
      const relief: ISurfaceClip | undefined = readSurfaceRelief(
        parent,
        root,
        surface.width!,
        surface.depth!,
        outline,
        {
          unread: (reason: string): void => void unread.add(reason),
          batches,
        },
      );
      if (relief === undefined && unread.size > 0)
        setDrawFault(root, {
          code: "graphic-flat",
          category: "warning",
          message: `The graphic "${label}" stays a flat plane because the surface underneath could not be read (${[...unread].join(", ")}).`,
        });
      const rootWorld: THREE.Matrix4 = root.matrixWorld.clone();
      const extraReliefs: readonly ISurfaceClip[] =
        batches.slice(1);
      const sheets: ISurfaceGraphicSheet[] = [];
      const activeTrackIndex: number = activeTracks.length;
      const shared = track.keys.length > 1 ? prepareSharedGraphicLayers() : undefined;
      const groups: THREE.Group[] = track.keys.map(
        (
          key: IAutoMovieSurfaceGraphicTrack["keys"][number],
          keyIndex: number,
        ): THREE.Group => {
          const made: ISurfaceGraphicFeed[] = [];
          const madeShots: ISurfaceGraphicShotMedia[] = [];
          const madeFootages: ISurfaceGraphicFootageMedia[] = [];
          const meshes: THREE.Mesh<THREE.BufferGeometry, THREE.Material>[][] = [];
          const shotMeshLists: THREE.Mesh<THREE.BufferGeometry, THREE.Material>[][] = [];
          const footageMeshLists: THREE.Mesh<THREE.BufferGeometry, THREE.Material>[][] = [];
          const before: number = sheets.length;
          function makeStandIn(): THREE.Material {
            return key.graphic.background === null
              ? new THREE.MeshBasicMaterial({
                  colorWrite: false,
                  depthWrite: false,
                  transparent: true,
                  ...SURFACE_GRAPHIC_OFFSET,
                })
              : createSurfaceGraphicMaterial(
                  key.graphic.emission,
                  key.graphic.background,
                );
          }
          function makeDark(): THREE.Material {
            return createSurfaceGraphicMaterial(key.graphic.emission, {
              r: 0,
              g: 0,
              b: 0,
              a: null,
            });
          }
          const built: ReturnType<typeof buildSurfaceGraphicKey> = buildSurfaceGraphicKey({
            ...(shared === undefined ? {} : { shared }),
            graphic: key.graphic,
            path: `${path}.keys[${keyIndex}].graphic`,
            feed: (layer: IAutoMovieSurfaceGraphicLayerFeed): THREE.Texture => {
              // As wide as the box's aspect on the face, `pixels` high, by the
              // rule the render inventory counts the target with.
              const raster: ReturnType<typeof rasterOf> = rasterOf(layer);
              const target: THREE.WebGLRenderTarget =
                new THREE.WebGLRenderTarget(raster.width, raster.height);
              const standIn: THREE.Material = makeStandIn();
              made.push({
                target,
                standIn,
                camera: layer.camera,
                meshes: [],
                group: null!,
                stage: null,
              });
              feeds.push(made[made.length - 1]!);
              return target.texture;
            },
            feeds: meshes,
            shot: (
              layer: IAutoMovieSurfaceGraphicLayerShot,
              layerIndex: number,
            ): THREE.Texture => {
              const raster: ReturnType<typeof rasterOf> = rasterOf(layer);
              const target: THREE.WebGLRenderTarget =
                new THREE.WebGLRenderTarget(raster.width, raster.height);
              const entry: ISurfaceGraphicShotMedia = {
                trackIndex: activeTrackIndex,
                keyIndex,
                keyTime: key.time,
                layerIndex,
                layer,
                target,
                standIn: makeStandIn(),
                darkMaterial: makeDark(),
                meshes: [],
                liveMaterials: [],
                group: null!,
                controller: null,
              };
              madeShots.push(entry);
              shotMedias.push(entry);
              return target.texture;
            },
            shots: shotMeshLists,
            footage: (
              layer: IAutoMovieSurfaceGraphicLayerFootage,
              layerIndex: number,
            ): THREE.Texture | null => {
              // Do ZERO decoding during prepare(): frames decode lazily on first visible render.
              const entry: ISurfaceGraphicFootageMedia = {
                trackIndex: activeTrackIndex,
                keyIndex,
                keyTime: key.time,
                layerIndex,
                layer,
                standIn: makeStandIn(),
                darkMaterial: makeDark(),
                meshes: [],
                liveMaterials: [],
                group: null!,
                controller: null,
              };
              madeFootages.push(entry);
              footageMedias.push(entry);
              return null;
            },
            footages: footageMeshLists,
            width: surface.width!,
            depth: surface.depth!,
            ...(outline === undefined ? {} : { outline }),
            ...(relief === undefined
              ? {}
              : {
                  relief,
                  rootWorld,
                  sheets,
                  ...(extraReliefs.length === 0 ? {} : { extraReliefs }),
                }),
            image: (asset: string): THREE.Texture | undefined =>
              textures.get(surfaceGraphicImageKey(model, asset)),
            font: (id: string): IAutoMovieFont | undefined => fonts.get(id),
            families,
            text,
            owned,
          });
          if (!built.success) errors.push(...built.errors);
          warnings.push(...(built.warnings ?? []));
          const group: THREE.Group = built.value;
          for (const sheet of sheets.slice(before)) sheet.key = group;
          made.forEach((feed: ISurfaceGraphicFeed, index: number): void => {
            feed.meshes = meshes[index]!;
            feed.liveMaterials = feed.meshes.map(
              (
                mesh: THREE.Mesh<THREE.BufferGeometry, THREE.Material>,
              ): THREE.Material => mesh.material,
            );
            feed.group = group;
            for (const material of new Set(feed.liveMaterials))
              addReadableVertexPatch(material, decodeSurfaceFeedPatch(encoded));
          });
          madeShots.forEach(
            (shotMedia: ISurfaceGraphicShotMedia, index: number): void => {
              shotMedia.meshes = shotMeshLists[index]!;
              shotMedia.liveMaterials = shotMedia.meshes.map(
                (mesh): THREE.Material => mesh.material,
              );
              shotMedia.group = group;
              for (const material of new Set(shotMedia.liveMaterials))
                addReadableVertexPatch(material, decodeSurfaceFeedPatch(encoded));
            },
          );
          madeFootages.forEach(
            (footageMedia: ISurfaceGraphicFootageMedia, index: number): void => {
              footageMedia.meshes = footageMeshLists[index]!;
              footageMedia.liveMaterials = footageMedia.meshes.map(
                (mesh): THREE.Material => mesh.material,
              );
              footageMedia.group = group;
            },
          );
          group.visible = false;
          root.add(group);
          return group;
        },
      );
      if (relief !== undefined) followSurfaceGraphic(root, relief.cells, sheets);
      keyGroups.push(groups);
      placeShared.push(shared?.finish());
      activeTracks.push(track);
    }
  } catch (error) {
    release();
    throw error;
  }

  let disposed: boolean = false;
  let activeShotSecond: number = 0;
  const resolvedByTrack: Map<
    number,
    ReadonlyMap<number, IAutoMovieFilmView.IScreenLayer>
  > = new Map();

  if (footageMedias.length > 0 && props.decodeFootageFrame === undefined) {
    footageSource = createFootageFrameSource(props.readFootageAsset);
  }

  function ensureFootageController(
    footageMedia: ISurfaceGraphicFootageMedia,
  ): ReturnType<typeof prepareScreenMediaLayer<THREE.Texture>> {
    if (footageMedia.controller !== null) return footageMedia.controller;
    const totalFrames = (): number | undefined =>
      footageMedia.layer.source.type === "sequence"
        ? footageMedia.layer.source.frames.length
        : (props.footageFrames?.get(footageMedia.layer.source.asset) ??
          footageSource?.totalFrames(footageMedia.layer.source));
    footageMedia.controller = prepareScreenMediaLayer<THREE.Texture>({
      id: `${props.shot.id}:${footageMedia.trackIndex}:${footageMedia.keyIndex}:${footageMedia.layerIndex}`,
      screenMesh: footageMedia.meshes[0]!,
      screenMeshes: footageMedia.meshes,
      layer: footageMedia.layer,
      totalFrames,
      decodeFrame: (
        frameIndex: number,
        sourceSecond: number,
      ): THREE.Texture | null => {
        if (props.decodeFootageFrame !== undefined) {
          const tex: THREE.Texture | null = props.decodeFootageFrame({
            source: footageMedia.layer.source,
            frameIndex,
            sourceSecond,
            fps: footageMedia.layer.fps,
          });
          if (tex !== null) {
            assignTextureColorSpace(tex, THREE.SRGBColorSpace);
            tex.flipY = false;
            tex.needsUpdate = true;
          }
          return tex;
        }
        return (
          footageSource?.decodeFrame(footageMedia.layer.source, frameIndex) ??
          null
        );
      },
      disposeFrame: (tex: THREE.Texture): void => {
        tex.dispose();
      },
    });
    return footageMedia.controller;
  }

  function setMeshMaterials(
    meshes: readonly THREE.Mesh<THREE.BufferGeometry, THREE.Material>[],
    material: THREE.Material | readonly THREE.Material[],
  ): void {
    if (material instanceof THREE.Material) {
      for (let i: number = 0; i < meshes.length; ++i) {
        meshes[i]!.material = material;
      }
      return;
    }
    if (material.length === 0) return;
    for (let i: number = 0; i < meshes.length; ++i) {
      meshes[i]!.material = i < material.length ? material[i]! : material[0]!;
    }
  }

  function swapDynamicScreensToStandIn(): [
    THREE.Mesh<THREE.BufferGeometry, THREE.Material>,
    THREE.Material,
  ][] {
    const saved: [
      THREE.Mesh<THREE.BufferGeometry, THREE.Material>,
      THREE.Material,
    ][] = [];
    for (const feed of feeds) {
      for (const mesh of feed.meshes) {
        saved.push([mesh, mesh.material]);
        mesh.material = feed.standIn;
      }
    }
    for (const shotMedia of shotMedias) {
      for (const mesh of shotMedia.meshes) {
        saved.push([mesh, mesh.material]);
        mesh.material = shotMedia.standIn;
      }
    }
    for (const footageMedia of footageMedias) {
      for (const mesh of footageMedia.meshes) {
        saved.push([mesh, mesh.material]);
        mesh.material = footageMedia.standIn;
      }
    }
    return saved;
  }

  const mounted: IAutoMovieRenderSurfaceGraphicsObject = {
    apply: (view): void => {
      if (view.shotId !== props.shot.id)
        throw new RangeError("Unexpected surface graphic shot");
      activeShotSecond = view.shotSecond ?? 0;
      resolvedByTrack.clear();
      let byNodeSurface:
        | Map<
            string,
            Map<string, (typeof view.surfaceGraphics)[number]>
          >
        | undefined;
      if (activeTracks.length > 4 && view.surfaceGraphics.length > 4) {
        byNodeSurface = new Map();
        for (const item of view.surfaceGraphics) {
          let surfaces = byNodeSurface.get(item.node);
          if (surfaces === undefined) {
            surfaces = new Map();
            byNodeSurface.set(item.node, surfaces);
          }
          if (!surfaces.has(item.surface)) surfaces.set(item.surface, item);
        }
      }
      for (const [index, track] of activeTracks.entries()) {
        const entry =
          byNodeSurface !== undefined
            ? byNodeSurface.get(track.node)?.get(track.surface)
            : view.surfaceGraphics.find(
                (item) =>
                  item.node === track.node && item.surface === track.surface,
              );
        const shown: number | undefined = entry?.key;
        if (entry?.screenLayers !== undefined) {
          const map: Map<number, IAutoMovieFilmView.IScreenLayer> = new Map();
          for (const sl of entry.screenLayers) map.set(sl.index, sl);
          resolvedByTrack.set(index, map);
        }
        const root: THREE.Group = roots[index]!;
        clearDrawFaults(root, "graphic-key-unknown");
        if (shown === undefined || !keyGroups[index]![shown]) setDrawFault(root, {
          code: "graphic-key-unknown",
          message: `The surface "${track.surface}" of "${track.node}" shows no graphic: it has no key ${shown ?? "for this moment"}.`,
        });
        for (const [key, group] of keyGroups[index]!.entries()) {
          group.visible = key === shown;
          if (group.visible) placeShared[index]?.(group);
        }
      }
    },
    ready: async (viewer?: THREE.Camera, depth: number = 0): Promise<void> => {
      if (disposed || depth >= 1 || footageSource === null) return;
      footageSource.beginReadyPass();
      try {
        for (const footageMedia of footageMedias) {
          if (
            footageMedia.meshes.length === 0 ||
            !footageMedia.group.visible ||
            footageMedia.group.parent?.visible !== true
          ) {
            continue;
          }
          const controller = ensureFootageController(footageMedia);
          const resolved: IAutoMovieFilmView.IScreenLayer | undefined =
            resolvedByTrack
              .get(footageMedia.trackIndex)
              ?.get(footageMedia.layerIndex);
          const planned = controller.plan(
            viewer,
            activeShotSecond - footageMedia.keyTime,
            depth,
            resolved,
          );
          if (
            !planned.visible ||
            planned.backgroundOnly ||
            planned.dark ||
            planned.frameIndex === null
          ) {
            continue;
          }
          const loaded: boolean = await footageSource.ready(
            footageMedia.layer.source,
            planned.frameIndex,
          );
          if (loaded) controller.clearMissing();
        }
      } finally {
        footageSource?.endReadyPass();
      }
    },
    renderFeeds: (
      renderer: IAutoMovieRenderFilmResponseRenderer,
      scene: THREE.Scene,
      camera: (id: string) => THREE.Camera | undefined,
      response?: { optics: IAutoMovieFilmOptics; seconds: number },
      viewer?: THREE.Camera,
      depth: number = 0,
    ): void => {
      if (disposed) return;
      if (depth >= 1) {
        // Single-level depth guard: inside a shown shot or feed, every dynamic
        // screen draws its graphic background only with zero renders or decodes.
        for (const feed of feeds) {
          if (feed.group.visible && feed.group.parent?.visible === true) {
            setMeshMaterials(feed.meshes, feed.standIn);
          }
        }
        for (const shotMedia of shotMedias) {
          if (shotMedia.group.visible && shotMedia.group.parent?.visible === true) {
            setMeshMaterials(shotMedia.meshes, shotMedia.standIn);
          }
        }
        for (const footageMedia of footageMedias) {
          if (
            footageMedia.group.visible &&
            footageMedia.group.parent?.visible === true
          ) {
            setMeshMaterials(footageMedia.meshes, footageMedia.standIn);
          }
        }
        return;
      }

      // Restore live feed materials at depth 0 in case a prior depth >= 1 call
      // left them on their graphic background stand-in.
      for (const feed of feeds) {
        if (
          feed.liveMaterials !== undefined &&
          feed.group.visible &&
          feed.group.parent?.visible === true
        ) {
          setMeshMaterials(feed.meshes, feed.liveMaterials);
        }
      }

      const seen: ((mesh: THREE.Mesh) => boolean) | undefined =
        viewer === undefined ? undefined : findSeen(viewer);
      const shownFeeds: ISurfaceGraphicFeed[] = feeds.filter(
        (feed: ISurfaceGraphicFeed): boolean =>
          feed.group.visible && feed.group.parent?.visible === true &&
          (seen === undefined || feed.meshes.some(seen)),
      );
      const activeShots: ISurfaceGraphicShotMedia[] = shotMedias.filter(
        (entry: ISurfaceGraphicShotMedia): boolean =>
          entry.group.visible && entry.group.parent?.visible === true,
      );
      const activeFootages: ISurfaceGraphicFootageMedia[] = footageMedias.filter(
        (entry: ISurfaceGraphicFootageMedia): boolean =>
          entry.group.visible && entry.group.parent?.visible === true,
      );
      if (
        shownFeeds.length === 0 &&
        activeShots.length === 0 &&
        activeFootages.length === 0
      )
        return;
      encoded.value = response === undefined ? 0 : 1;

      // 1. Render live camera feeds (swapping all dynamic screens to their graphic
      //    background so no screen ever shows itself or recurses).
      if (shownFeeds.length > 0) {
        const saved = swapDynamicScreensToStandIn();
        const previous: THREE.WebGLRenderTarget | null =
          renderer.getRenderTarget();
        // The feeds show one instant, so cameras of the same layers share its shadow maps.
        let kept: { readonly mask: number; readonly release: () => void } | undefined;
        try {
          for (const feed of shownFeeds) {
            const view: THREE.Camera | undefined = camera(feed.camera);
            for (const mesh of feed.meshes)
              clearDrawFaults(mesh, "feed-camera-missing");
            if (view === undefined) {
              if (feed.meshes[0] !== undefined)
                setDrawFault(feed.meshes[0], {
                  code: "feed-camera-missing",
                  message: `The screen keeps its last picture, because the camera "${feed.camera}" that feeds it is not built.`,
                });
              continue;
            }
            const perspective: THREE.PerspectiveCamera | null =
              isPerspectiveCamera(view) ? view : null;
            const aspect: number | undefined = perspective?.aspect;
            if (perspective !== null) {
              perspective.aspect = feed.target.width / feed.target.height;
              perspective.updateProjectionMatrix();
            }

            if (kept !== undefined && kept.mask !== view.layers.mask) {
              kept.release();
              kept = undefined;
            }

            // The camera gets its own aspect back even when the draw throws.
            try {
              renderer.setRenderTarget(feed.target);
              if (response === undefined) renderer.render(scene, view);
              else {
                // The film's own response, so the screen shows the exposed and
                // graded picture; each feed keeps a stage at its own raster.
                feed.stage ??= createFilmResponseStage();
                drawFilmResponseStage(feed.stage, {
                  renderer,
                  scene,
                  camera: view,
                  optics: response.optics,
                  seconds: response.seconds,
                  width: feed.target.width,
                  height: feed.target.height,
                });
              }
              kept ??= { mask: view.layers.mask, release: keepShadows(scene) };
            } finally {
              if (perspective !== null) {
                perspective.aspect = aspect!;
                perspective.updateProjectionMatrix();
              }
            }
          }
        } finally {
          kept?.release();
          renderer.setRenderTarget(previous);
          for (const [mesh, material] of saved) mesh.material = material;
        }
      }

      // 2. Render referenced shot screen layers on demand when in view at depth 0.
      for (const shotMedia of activeShots) {
        if (shotMedia.meshes.length === 0) continue;
        if (shotMedia.controller === null) {
          const duration: number | undefined = props.shotDurations?.get(
            shotMedia.layer.shot,
          );
          shotMedia.controller = prepareScreenMediaLayer<boolean>({
            id: `${props.shot.id}:${shotMedia.trackIndex}:${shotMedia.keyIndex}:${shotMedia.layerIndex}`,
            screenMesh: shotMedia.meshes[0]!,
            screenMeshes: shotMedia.meshes,
            layer: shotMedia.layer,
            ...(duration === undefined ? {} : { sourceDuration: duration }),
            prepareShot: (shotId: string, sourceSecond: number): boolean => {
              if (props.renderShotLayer === undefined) return false;
              const saved = swapDynamicScreensToStandIn();
              const previous: THREE.WebGLRenderTarget | null =
                renderer.getRenderTarget();
              try {
                renderer.setRenderTarget(shotMedia.target);
                const drawn = props.renderShotLayer({
                  shot: shotId,
                  sourceSecond,
                  target: shotMedia.target,
                  renderer,
                  ...(response === undefined ? {} : { response }),
                  depth: 1,
                });
                return drawn !== false;
              } finally {
                renderer.setRenderTarget(previous);
                for (const [mesh, material] of saved) mesh.material = material;
              }
            },
          });
        }
        const resolved: IAutoMovieFilmView.IScreenLayer | undefined =
          resolvedByTrack.get(shotMedia.trackIndex)?.get(shotMedia.layerIndex);
        const result = shotMedia.controller.update(
          viewer,
          activeShotSecond - shotMedia.keyTime,
          0,
          resolved,
        );
        if (!result.visible) continue;
        for (const mesh of shotMedia.meshes)
          clearDrawFaults(mesh, "screen-shot-missing");
        if (result.backgroundOnly) {
          setMeshMaterials(shotMedia.meshes, shotMedia.standIn);
          continue;
        }
        if (result.dark) {
          setMeshMaterials(shotMedia.meshes, shotMedia.darkMaterial);
          continue;
        }
        if (result.frame !== true) {
          setMeshMaterials(shotMedia.meshes, shotMedia.darkMaterial);
          setDrawFault(shotMedia.meshes[0]!, {
            code: "screen-shot-missing",
            message: `The screen shows dark because shot "${shotMedia.layer.shot}" could not be rendered at source second ${result.sourceSecond}.`,
          });
          continue;
        }
        setMeshMaterials(shotMedia.meshes, shotMedia.liveMaterials);
      }

      // 3. Decode moving-footage frames lazily on demand when in view at depth 0.
      for (const footageMedia of activeFootages) {
        if (footageMedia.meshes.length === 0) continue;
        const controller = ensureFootageController(footageMedia);
        const resolved: IAutoMovieFilmView.IScreenLayer | undefined =
          resolvedByTrack
            .get(footageMedia.trackIndex)
            ?.get(footageMedia.layerIndex);
        const result = controller.update(
          viewer,
          activeShotSecond - footageMedia.keyTime,
          0,
          resolved,
        );
        if (!result.visible) continue;
        for (const mesh of footageMedia.meshes)
          clearDrawFaults(mesh, "screen-footage-missing");
        if (result.backgroundOnly) {
          setMeshMaterials(footageMedia.meshes, footageMedia.standIn);
          continue;
        }
        if (result.dark || result.frame === null) {
          setMeshMaterials(footageMedia.meshes, footageMedia.darkMaterial);
          if (!result.dark) {
            setDrawFault(footageMedia.meshes[0]!, {
              code: "screen-footage-missing",
              message: `The screen shows dark because footage has no decodable frame at source second ${result.sourceSecond} (frame ${result.frameIndex}).`,
            });
          }
          continue;
        }
        for (const material of new Set(footageMedia.liveMaterials)) {
          const textured = material as
            | THREE.MeshBasicMaterial
            | THREE.MeshLambertMaterial;
          if (textured.map !== result.frame) {
            textured.map = result.frame;
            textured.needsUpdate = true;
          }
        }
        setMeshMaterials(footageMedia.meshes, footageMedia.liveMaterials);
      }
    },
    dispose: (): void => {
      if (disposed) return;
      disposed = true;
      resolvedByTrack.clear();
      release();
    },
  };
  return errors.length === 0
    ? { success: true, value: mounted, warnings }
    : {
        success: false,
        value: roots.length === 0 ? null : mounted,
        errors,
        warnings,
      };
}
