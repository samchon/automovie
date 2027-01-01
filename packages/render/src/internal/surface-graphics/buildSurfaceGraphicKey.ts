import type {
  IAutoMovieConstraintError,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";
import * as THREE from "three";

import { fixShadowRole } from "../environment-lighting/fixShadowRole";
import type { IBuildSurfaceGraphicKeyProps } from "./IBuildSurfaceGraphicKeyProps";
import type { ISurfaceGraphicAnchor } from "./ISurfaceGraphicAnchor";
import type { ISurfaceGraphicMesh } from "./ISurfaceGraphicMesh";
import type { ISurfaceClip } from "./ISurfaceClip";
import { SURFACE_GRAPHIC_FULL_BOX } from "./SURFACE_GRAPHIC_FULL_BOX";
import { SURFACE_GRAPHIC_OFFSET } from "./SURFACE_GRAPHIC_OFFSET";
import { SURFACE_GRAPHIC_ORDER } from "./SURFACE_GRAPHIC_ORDER";
import { SURFACE_GRAPHIC_SEAL_ALPHA } from "./SURFACE_GRAPHIC_SEAL_ALPHA";
import { buildCarriedSurfaceMeshes } from "./buildCarriedSurfaceMeshes";
import { clipSurfaceGraphicGeometry } from "./clipSurfaceGraphicGeometry";
import { createSurfaceGraphicMaterial } from "./createSurfaceGraphicMaterial";
import { createSurfaceGraphicQuad } from "./createSurfaceGraphicQuad";
import type { prepareSharedGraphicLayers } from "./prepareSharedGraphicLayers";
import { surfaceGraphicImageMesh } from "./surfaceGraphicImageMesh";
import { surfaceGraphicMesh } from "./surfaceGraphicMesh";
import { surfaceGraphicTextMesh } from "./surfaceGraphicTextMesh";

/**
 * Build one key's graphic as a group of meshes on the face.
 *
 * The first mesh covers the whole face: the background's colour, or, for a
 * `null` background, a material that writes no colour, so the face still exists
 * as the region the mask paints whatever the layers hold. Each layer follows as
 * its own mesh in order. Render order rises with draw order from
 * GRAPHIC_ORDER, the face at it and layer `i` at one more than `i` past
 * it, and no layer writes depth, so the layers stack by order rather than by
 * depth offsets. That order lies below every other blended mesh, so a flame or a
 * glass in front of a graphic draws over it instead of being painted over.
 *
 * After the layers, every mesh that writes colour is drawn once more as a seal
 * that writes its depth and no colour, at one order past the last layer, with
 * the layer's own texture and opacity discarding where it covers nothing. So
 * any blended mesh drawn later behind the graphic, the graphic's own host face
 * included when that face is a blended pane of glass or a pool's water, is
 * hidden where the graphic covers: the lettering is neither dimmed in beauty
 * nor held out of the plate by the surface it lies on, and the host draws as
 * itself everywhere else. A feed's seal takes no texture, because a feed is
 * drawn into while the scene renders, and covers its whole quad. Under a
 * translucent layer on a blended host the host's own colour is left out, as the
 * only order one sorted pass offers is the seal's.
 *
 * Image layers take the texture `image` returns for their asset. A `contain`
 * fit shrinks the quad to the image's aspect inside its box, centred; a `cover`
 * fit keeps the box and narrows the texture window to crop, centred; `stretch`
 * maps the whole image onto the box. Aspects are taken in metres on the face,
 * from the image's pixel width and height. A text layer draws triangulated
 * glyphs from its explicit font, or a quad with the picture of a text that the
 * browser set.
 * A feed layer shows the texture `feed` returns, the camera's picture with its
 * first row at the bottom, under the emission.
 *
 * With an `outline`, every mesh, the face included, is clipped to it by
 * `clipSurfaceGraphicGeometry`, so neither the face the mask paints
 * nor any layer reaches past the surface, whatever pass draws them. With a
 * `relief`, every mesh is laid on the triangles of the drawn surface, so it
 * bends as the surface does and keeps no distance from it. When the carrier is
 * a GPU-deformed skin, a wind-bent leaf or an instanced crowd member, each
 * layer and its seal inherit the carrier's weights and vertex program.
 *
 * Every geometry, material and text picture is pushed to `owned` as it
 * is made, so the caller releases them even when a later layer throws.
 */
export function buildSurfaceGraphicKey(
  props: IBuildSurfaceGraphicKeyProps & { readonly shared?: ReturnType<typeof prepareSharedGraphicLayers> },
): IAutoMovieResult<THREE.Group, IAutoMovieConstraintError | IAutoMovieGeometryError> {
  const { graphic, width, depth, owned }: typeof props = props;
  const group: THREE.Group = new THREE.Group();
  const fed: Set<THREE.Mesh> = new Set();
  const feedLists: Map<
    ISurfaceGraphicMesh,
    THREE.Mesh<THREE.BufferGeometry, THREE.Material>[]
  > = new Map();

  const face: ISurfaceGraphicMesh = surfaceGraphicMesh(
    createSurfaceGraphicQuad(width, depth, SURFACE_GRAPHIC_FULL_BOX),
    graphic.background === null
      ? new THREE.MeshBasicMaterial({
          colorWrite: false,
          depthWrite: false,
          transparent: true,
          ...SURFACE_GRAPHIC_OFFSET,
        })
      : createSurfaceGraphicMaterial(graphic.emission, graphic.background),
    owned,
  );
  face.renderOrder = SURFACE_GRAPHIC_ORDER;
  group.add(face);
  const layered: ISurfaceGraphicMesh[] = [face];
  const errors: (IAutoMovieConstraintError | IAutoMovieGeometryError)[] = [];
  const warnings: (IAutoMovieConstraintError | IAutoMovieGeometryError)[] = [];

  const { shared } = props;
  const kept = shared && new Map<
    ISurfaceGraphicMesh,
    ReturnType<ReturnType<typeof prepareSharedGraphicLayers>["keep"]>
  >();
  for (const [index, layer] of graphic.layers.entries()) {
    const reusable = shared && (layer.kind === "rect" || layer.kind === "text" || layer.kind === "image");
    if (shared && reusable && shared.reuse(graphic, index, group)) continue;
    const errorsBefore = errors.length;
    const warningsBefore = warnings.length;
    let drawn: ISurfaceGraphicMesh;
    if (layer.kind === "text") {
      const text: ReturnType<typeof surfaceGraphicTextMesh> =
        surfaceGraphicTextMesh(layer, props, `${props.path}.layers[${index}]`);
      if (!text.success) errors.push(...text.errors);
      warnings.push(...(text.warnings ?? []));
      if (text.value === null) continue;
      drawn = text.value;
    } else if (layer.kind === "image") {
      const image: ISurfaceGraphicMesh | null = surfaceGraphicImageMesh(
        layer,
        props,
      );
      if (image === null) continue;
      drawn = image;
    } else if (layer.kind === "rect") {
      drawn = surfaceGraphicMesh(
        createSurfaceGraphicQuad(width, depth, layer),
        createSurfaceGraphicMaterial(graphic.emission, layer.color),
        owned,
      );
    } else if (layer.kind === "feed") {
      drawn = surfaceGraphicMesh(
        // A render target's first row is the picture's bottom, so
        // the window runs v from 1 at the top to 0 at the bottom.
        createSurfaceGraphicQuad(width, depth, layer, {
          u0: 0,
          v0: 1,
          u1: 1,
          v1: 0,
        }),
        createSurfaceGraphicMaterial(
          graphic.emission,
          { r: 1, g: 1, b: 1, a: null },
          props.feed(layer),
        ),
        owned,
      );
      const list: THREE.Mesh<THREE.BufferGeometry, THREE.Material>[] = [drawn];
      props.feeds?.push(list);
      feedLists.set(drawn, list);
      fed.add(drawn);
    } else if (layer.kind === "shot") {
      const targetTexture: THREE.Texture | null =
        props.shot?.(layer, index) ?? null;
      drawn = surfaceGraphicMesh(
        // Like a live feed, a shot screen draws into a render target (v0 = 1, v1 = 0).
        createSurfaceGraphicQuad(width, depth, layer, {
          u0: 0,
          v0: 1,
          u1: 1,
          v1: 0,
        }),
        createSurfaceGraphicMaterial(
          graphic.emission,
          { r: 1, g: 1, b: 1, a: null },
          targetTexture,
        ),
        owned,
      );
      const list: THREE.Mesh<THREE.BufferGeometry, THREE.Material>[] = [drawn];
      props.shots?.push(list);
      feedLists.set(drawn, list);
      fed.add(drawn);
    } else {
      // layer.kind === "footage": decoded frames and image sequences have top row at v = 0.
      const frameTexture: THREE.Texture | null =
        props.footage?.(layer, index) ?? null;
      drawn = surfaceGraphicMesh(
        createSurfaceGraphicQuad(width, depth, layer, {
          u0: 0,
          v0: 0,
          u1: 1,
          v1: 1,
        }),
        createSurfaceGraphicMaterial(
          graphic.emission,
          { r: 1, g: 1, b: 1, a: null },
          frameTexture,
        ),
        owned,
      );
      const list: THREE.Mesh<THREE.BufferGeometry, THREE.Material>[] = [drawn];
      props.footages?.push(list);
      feedLists.set(drawn, list);
      fed.add(drawn);
    }
    drawn.renderOrder = SURFACE_GRAPHIC_ORDER + 1 + index;
    group.add(drawn);
    layered.push(drawn);
    // A warning or refusal belongs to this key's source path. Build it
    // independently at the next key so its own findings are preserved.
    if (shared && reusable && errors.length === errorsBefore && warnings.length === warningsBefore)
      kept!.set(drawn, shared.keep(graphic, index, group, drawn));
  }

  const sealOrder: number = SURFACE_GRAPHIC_ORDER + 1 + graphic.layers.length;
  const stride: number = graphic.layers.length + 1;
  // Clip to the declared outline first, before laying on relief triangles.
  if (props.outline !== undefined) {
    for (const child of layered) {
      const clipped: THREE.BufferGeometry = clipSurfaceGraphicGeometry(
        child.geometry,
        props.outline,
      );
      owned.push(clipped);
      child.geometry = clipped;
    }
  }

  const carriedSeals: THREE.Mesh<
    THREE.BufferGeometry,
    THREE.MeshBasicMaterial
  >[] = [];
  const plainLayered: ISurfaceGraphicMesh[] = [];
  if (props.relief !== undefined) {
    const reliefs: readonly ISurfaceClip[] = [
      props.relief,
      ...(props.extraReliefs ?? []),
    ];
    const rootWorld: THREE.Matrix4 = props.rootWorld ?? new THREE.Matrix4();
    for (const child of layered) {
      const baseGeometry: THREE.BufferGeometry = child.geometry;
      const record = kept?.get(child);
      const sheetStart = props.sheets?.length ?? 0;
      const isFeed: boolean = fed.has(child);
      let replaced: boolean = false;
      for (const [reliefIndex, cells] of reliefs.entries()) {
        const sourceGeometry: THREE.BufferGeometry =
          reliefIndex + 1 < reliefs.length
            ? baseGeometry.clone()
            : baseGeometry;
        const anchors: ISurfaceGraphicAnchor[] = [];
        const clipped: THREE.BufferGeometry = clipSurfaceGraphicGeometry(
          sourceGeometry,
          cells,
          anchors,
        );
        const carried: ReturnType<typeof buildCarriedSurfaceMeshes> =
          buildCarriedSurfaceMeshes({
            clipped,
            anchors,
            material: child.material,
            renderOrder: child.renderOrder,
            sealOrder,
            isFeed,
            rootWorld,
            owned,
            ...(props.sheets === undefined ? {} : { sheets: props.sheets }),
            reuseMaterial: reliefIndex === 0,
          });
        if (carried !== null) {
          if (!replaced) {
            group.remove(child);
            if (record) record.nodes.length = 0;
            if (isFeed) {
              const list:
                | THREE.Mesh<THREE.BufferGeometry, THREE.Material>[]
                | undefined = feedLists.get(child);
              if (list !== undefined) list.length = 0;
            }
            replaced = true;
          }
          if (
            owned.indexOf(clipped) < 0 &&
            carried.layers.some((m) => m.geometry === clipped)
          )
            owned.push(clipped);
          for (const layerMesh of carried.layers) {
            shared?.order(layerMesh, child.renderOrder + stride);
            group.add(layerMesh);
            if (isFeed) feedLists.get(child)?.push(layerMesh);
          }
          if (shared)
            for (const seal of carried.seals)
              shared.order(seal, child.renderOrder + 3 * stride);
          carriedSeals.push(...carried.seals);
          record?.nodes.push(...carried.layers, ...carried.seals);
        } else if (reliefIndex === 0) {
          props.sheets?.push({ geometry: clipped, anchors });
          owned.push(clipped);
          child.geometry = clipped;
          plainLayered.push(child);
        } else {
          clipped.dispose();
        }
      }
      if (record && props.sheets) record.sheets = props.sheets.slice(sheetStart);
    }
  } else {
    plainLayered.push(...layered);
  }

  // The seals, on the clipped geometry, after every layer.
  for (const child of plainLayered) {
    const material: THREE.MeshBasicMaterial | THREE.MeshLambertMaterial =
      child.material;
    if (!material.colorWrite) continue;
    const seal: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial> =
      new THREE.Mesh(
        child.geometry,
        new THREE.MeshBasicMaterial({
          colorWrite: false,
          depthWrite: true,
          transparent: true,
          map: fed.has(child) ? null : material.map,
          opacity: material.opacity,
          alphaTest: SURFACE_GRAPHIC_SEAL_ALPHA,
          side: material.side,
          ...SURFACE_GRAPHIC_OFFSET,
        }),
      );
    owned.push(seal.material);
    // A layer may change its picture with the view; its seal covers the same.
    if (!fed.has(child))
      seal.onBeforeRender = (): void => {
      seal.material.map = material.map;
    };
    fixShadowRole(seal, { cast: false, receive: false });
    seal.renderOrder = sealOrder;
    shared?.order(seal, child.renderOrder + 2 * stride);
    group.add(seal);
    kept?.get(child)?.nodes.push(seal);
  }
  for (const seal of carriedSeals) group.add(seal);

  return errors.length === 0
    ? { success: true, value: group, warnings }
    : { success: false, value: group, errors, warnings };
}
