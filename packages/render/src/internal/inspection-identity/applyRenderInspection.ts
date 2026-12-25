import type {
  IAutoMovieInspectionFocus,
  IAutoMovieInspectionKindStyle,
  IAutoMovieInspectionLabelPlacement,
  IAutoMovieInspectionLegendEntry,
  IAutoMovieInspectionRequest,
  IAutoMovieMark,
  IAutoMovieMeshDefect,
  IAutoMovieRasterLabelFont,
} from "@automovie/interface";
import * as THREE from "three";

import { AutoMovieRenderInspectionEffect } from "../../scene/inspection/AutoMovieRenderInspectionEffect";
import type { AutoMovieRenderInspectionGeometry } from "../../scene/inspection/AutoMovieRenderInspectionGeometry";
import type { AutoMovieRenderInspectionMaterial } from "../../scene/inspection/AutoMovieRenderInspectionMaterial";
import type { IAutoMovieRenderApplyInspectionProps } from "../../scene/inspection/IAutoMovieRenderApplyInspectionProps";
import type { IAutoMovieRenderInspectionHandle } from "../../scene/inspection/IAutoMovieRenderInspectionHandle";
import type { IAutoMovieRenderInspectionMarkSet } from "../../scene/inspection/IAutoMovieRenderInspectionMarkSet";
import type { IAutoMovieRenderInspectionMeasured } from "../../scene/inspection/IAutoMovieRenderInspectionMeasured";
import type { IAutoMovieRenderInspectionOverlay } from "../../scene/inspection/IAutoMovieRenderInspectionOverlay";
import type { IAutoMovieRenderInspectionPath } from "../../scene/inspection/IAutoMovieRenderInspectionPath";
import type { IAutoMovieRenderSectionRenderer } from "../../scene/inspection/IAutoMovieRenderSectionRenderer";
import type { IAutoMovieRenderModeHandle } from "../../scene/viewer/IAutoMovieRenderModeHandle";
import type { IAutoMovieRenderPass } from "../../scene/viewer/IAutoMovieRenderPass";
import type { IAutoMovieRenderViewerSubjectBounds } from "../../scene/viewer/IAutoMovieRenderViewerSubjectBounds";
import type { IBuildInspectionMarksOptions } from "../diagnostic-overlays/IBuildInspectionMarksOptions";
import type { IInspectionGridPlane } from "../diagnostic-overlays/IInspectionGridPlane";
import type { IInspectionUnderlay } from "../diagnostic-overlays/IInspectionUnderlay";
import type { IInspectionUnderlayPlacement } from "../diagnostic-overlays/IInspectionUnderlayPlacement";
import type { IPlacedInspectionUnderlay } from "../diagnostic-overlays/IPlacedInspectionUnderlay";
import { buildInspectionMarks } from "../diagnostic-overlays/buildInspectionMarks";
import { chooseInspectionMarks } from "../diagnostic-overlays/chooseInspectionMarks";
import { colorInspectionObjects } from "../diagnostic-overlays/colorInspectionObjects";
import { createInspectionGrid } from "../diagnostic-overlays/createInspectionGrid";
import { createInspectionUnderlay } from "../diagnostic-overlays/createInspectionUnderlay";
import { legendInspectionGrid } from "../diagnostic-overlays/legendInspectionGrid";
import { legendInspectionMarks } from "../diagnostic-overlays/legendInspectionMarks";
import { measureInspectionGrid } from "../diagnostic-overlays/measureInspectionGrid";
import { mergeInspectionLegends } from "../diagnostic-overlays/mergeInspectionLegends";
import { placeInspectionUnderlay } from "../diagnostic-overlays/placeInspectionUnderlay";
import { resolveInspectionColors } from "../diagnostic-overlays/resolveInspectionColors";
import { measureInspectionBounds } from "../displayed-geometry/measureInspectionBounds";
import { measureInspectionMeshes } from "../displayed-geometry/measureInspectionMeshes";
import { measureInspectionPaths } from "../displayed-geometry/measureInspectionPaths";
import { clearDrawFaults } from "../draw-faults/clearDrawFaults";
import { readDrawFaults } from "../draw-faults/readDrawFaults";
import { setDrawFault } from "../draw-faults/setDrawFault";
import { applySectionPlanes } from "../render-modes/applySectionPlanes";
import { restoreRenderModeState } from "../render-modes/restoreRenderModeState";
import { restoreSceneRenderModeOnce } from "../render-modes/restoreSceneRenderModeOnce";
import { applyRenderPass } from "../render-passes/applyRenderPass";
import { settleRequestPass } from "../render-passes/settleRequestPass";
import { SECTION_CROSSING } from "../section-layers/SECTION_CROSSING";
import { markSectionLayers } from "../section-layers/markSectionLayers";
import { nameSectionLayer } from "../section-layers/nameSectionLayer";
import { readSectionLayers } from "../section-layers/readSectionLayers";
import { isMesh } from "../three-kinds/isMesh";
import { DEFECT_KINDS } from "./DEFECT_KINDS";
import type { IApplyInspectionPaintKindsEntry } from "./IApplyInspectionPaintKindsEntry";
import type { IApplyInspectionReservedItem } from "./IApplyInspectionReservedItem";
import type { IInspectionChosen } from "./IInspectionChosen";
import type { IInspectionIdentities } from "./IInspectionIdentities";
import type { IInspectionLedger } from "./IInspectionLedger";
import type { IInspectionPlaced } from "./IInspectionPlaced";
import { INSPECTION_PALETTE } from "./INSPECTION_PALETTE";
import { admitInspectionPatterns } from "./admitInspectionPatterns";
import { applyInspectionSection } from "./applyInspectionSection";
import { createInspectionLedger } from "./createInspectionLedger";
import { focusRenderInspection } from "./focusRenderInspection";
import { identifyInspectionPath } from "./identifyInspectionPath";
import { listRenderInspectionPaths } from "./listRenderInspectionPaths";
import { matchInspectionIdentity } from "./matchInspectionIdentity";
import { matchInspectionPath } from "./matchInspectionPath";
import { placeInspectionLabels } from "./placeInspectionLabels";
import { readInspectionIdentities } from "./readInspectionIdentities";
import { readRenderInspectionPath } from "./readRenderInspectionPath";
import { surfaceLegend } from "./surfaceLegend";
import { underlayLegend } from "./underlayLegend";

/**
 * Turn a built scene into the picture an inspection request asks for, in
 * place, and return the handle that keeps its shade and marks current and
 * puts the scene back.
 *
 * The applied scene is drawn by three.js like any other, so the inspector
 * page and the draw-only function show the same picture. In order:
 *
 * 1. **Kinds.** `listInspectionKindOptions` admits lifetime declarations,
 *    supplied kinds, and kinds the inspection measures under the request. A
 *    `marks` pattern that matches none throws and lists the available names.
 *    Matching supplied or measured marks provide the geometry to draw.
 * 2. **Measured marks.** Asked edges and defect kinds are measured on every
 *    drawn, visible mesh that `hide` does not leave out; batched meshes are
 *    not measured. Edges drawn over a surface show how its triangles follow
 *    the form, and with `surface` off they are drawn alone; no material is
 *    switched to wireframe. With `grid`, the asked `grid`, `grid/axis` and
 *    `grid/origin` kinds are measured on the floor rectangle: a mark per named
 *    line, `grid/x<v>` or `grid/z<v>`, so a label reads its coordinate. One
 *    plane draws every line when `parts` and `hide` leave the whole grid in.
 * 3. **Selection.** Every drawn object and every mark of an asked kind has a
 *    path, and a mark's path extends the path of the object it belongs to, so
 *    one pattern selects, hides, labels and colours objects and marks alike:
 *    `parts=hero/torso/section/3` draws one curve. An object or a mark is
 *    selected when `parts` is empty or one of its patterns matches, and no
 *    `hide` pattern matches; a mark whose anchor object is invisible or
 *    matched by `hide` is left out too. A `parts`, `hide`, `label` or `color`
 *    pattern that matches no object, mark or kind throws before anything
 *    changes, so a mistyped name is not an empty picture.
 * 4. **Isolation.** Unselected objects, and every mesh when `surface` is off,
 *    are taken off all layers. A layer is tested per object, so the objects
 *    beneath an isolated one stay as they were selected, which hiding it
 *    would not allow.
 * 5. **Shade.** Surfaces are drawn in the pass `shade` names, a built-in one or
 *    one of `passes`, with its settings of the request; a name neither has and
 *    a setting the pass does not take throw before anything changes. The
 *    `outline` pass draws the lines of the selected meshes only, as if the
 *    others were not there. The `pose` pass draws the
 *    skeleton of the whole scene, since a bone is not a drawn object and has
 *    no path to select.
 * 6. **Colours and marks.** Meshes a `color` pattern matches take its colour as
 *    `AutoMovieRenderInspectionMaterial.colorObjects` draws it. Selected
 *    marks are drawn in their kind's colour, or the `color` a pattern gives
 *    the kind, or the flag colour when flagged, as lines `stroke` pixels wide
 *    and points three strokes across. A kind in the colour of another one, of
 *    the flag or of a surface of the active pass keeps it, and its legend entry
 *    names whose colour it shares. With `xray` marks ignore depth.
 *    With `underlay`, the named image of `references` is laid on the floor as
 *    an unlit plane drawn over coplanar floor geometry. Two pins fix its
 *    metres per pixel and its turn in closed form from the texture's pixel
 *    size, with the first pin's pixel on its floor point; corners lay it
 *    unturned. The legend lists it with the resolved metres per pixel and
 *    turn. An image that the references lack or that has no pixels is not laid,
 *    and one whose shape is not the corner rectangle's to half a pixel on each side
 *    keeps its shape at the rectangle's width. The legend tells both.
 * 7. **Section.** With `section`, the plane is given to every material in the
 *    scene, marks included. It cuts three.js's built-in materials, the guide
 *    passes and inspection shades, and the marks. A film's own shader
 *    material is cut only when its shader includes three.js's clipping
 *    chunks. With `layers`, what each of its patterns draws is cut in the
 *    plane again at every update: one line colour per pattern, and a flagged
 *    point where the lines of two patterns cross. These marks need no entry in
 *    `marks` or `parts`, and `hide` leaves them out.
 *
 * The legend lists each drawn kind once with its number of marks, a flag
 * entry per kind with flagged marks, and the surface colours the pass names
 * with the number of surfaces shaded. Marks that cannot be drawn, because their
 * object or their coordinates are missing, and colours that the pass does not take
 * have an entry with their number in the flag colour. `effects` states what
 * the operations above changed, each by its own declaration. `selected` lists the
 * paths the request selected, and `labels` places the names the `label`
 * patterns ask for on a picture.
 *
 * A failure at any step undoes the steps before it and throws. An engine
 * refusal while measuring a mesh is rethrown naming the mesh's path.
 *
 * ```ts
 * const inspection = applyInspection({
 *   scene,
 *   request,
 *   marks: production.marks?.(2.4),
 * });
 * try {
 *   production.seek(2.4);
 *   inspection.update(production.marks?.(2.4));
 *   renderer.render(scene, camera);
 * } finally {
 *   inspection.restore();
 * }
 * ```
 */
export function applyRenderInspection(
  props: IAutoMovieRenderApplyInspectionProps,
): IAutoMovieRenderInspectionHandle {
  const scene: THREE.Scene = props.scene;
  const request: IAutoMovieInspectionRequest = props.request;
  if (request.stroke <= 0)
    throw new Error(
      `Inspection stroke ${request.stroke} is not a positive width`,
    );
  const layers: ReadonlySet<string> = new Set(request.layers);
  const { section } = request;
  if (section === null && layers.size !== 0)
    throw new Error("Inspection layers need a section, the plane that cuts them");
  const { pass, values }: ReturnType<typeof settleRequestPass> =
    settleRequestPass(request, props.passes);

  // Kind admission includes names declared for frames outside the current one.
  const supplied: readonly IAutoMovieMark[] = props.marks ?? [];
  const defects: IAutoMovieMeshDefect.Kind[] = DEFECT_KINDS.filter(
    (kind: IAutoMovieMeshDefect.Kind): boolean =>
      kind !== "sliver" || request.sliver !== null,
  );
  const admitPaths: ReturnType<typeof admitInspectionPatterns> =
    admitInspectionPatterns(
      request,
      supplied,
      layers.size === 0
        ? props.markKinds
        : [
            ...(props.markKinds ?? []),
            ...[...layers].map(nameSectionLayer),
            SECTION_CROSSING,
          ],
    );
  function asks(kind: string): boolean {
    return request.marks.some((pattern: string): boolean =>
      matchInspectionPath(kind, pattern),
    );
  }

  // An object is matched by its inspection path or by its identity path, and a
  // path without an object, such as a mark's, by the identity its leading
  // object path gives it.
  const identities: IInspectionIdentities =
    readInspectionIdentities(scene);
  function identityOf(object: THREE.Object3D): string {
    return identities.objects.get(object)!;
  }
  function identify(path: string): string {
    return identifyInspectionPath(path, (prefix: string): string | undefined =>
      identities.aliases.get(prefix),
    );
  }
  function hiddenAt(path: string, identity: string): boolean {
    return request.hide.some((pattern: string): boolean =>
      matchInspectionIdentity(path, identity, pattern),
    );
  }
  function hidden(path: string): boolean {
    return hiddenAt(path, identify(path));
  }

  // An underlay that cannot be laid as asked is laid as near as it can be, and told in the legend.
  const underlayTexture: THREE.Texture | null =
    request.underlay === null
      ? null
      : (props.references?.[request.underlay.name] ?? null);
  const underlay: IPlacedInspectionUnderlay =
    request.underlay === null
      ? { placement: null, problem: null }
      : underlayTexture === null
        ? {
            placement: null,
            problem: `The underlay "${request.underlay.name}" is not laid, because the subject has no reference image of this name; it has ${Object.keys(props.references ?? {}).join(", ") || "none"}.`,
          }
        : placeInspectionUnderlay(request.underlay, {
            width: underlayTexture.width,
            height: underlayTexture.height,
          });
  const underlayPlacement: IInspectionUnderlayPlacement | null =
    underlay.placement;

  // Measured marks on every drawn, visible mesh the request does not hide, and
  // the floor grid, read before any state changes.
  const drawn: IAutoMovieRenderInspectionPath[] = listRenderInspectionPaths(
    scene,
  );
  const measuredMeshes: AutoMovieRenderInspectionGeometry.IMeasureMeshesResult =
    measureInspectionMeshes({
      drawn,
      defects,
      sliver: request.sliver,
      asks,
      hidden: (path: string, mesh: THREE.Mesh): boolean =>
        hiddenAt(path, identityOf(mesh)),
    });
  const meshes: AutoMovieRenderInspectionGeometry.IMeasureMeshesResult["meshes"] =
    measuredMeshes.meshes;
  // The grid is fixed in the scene root's frame, so its marks never move.
  const floor: IAutoMovieRenderInspectionMeasured | null =
    request.grid === null
      ? null
      : {
          anchor: scene,
          marks: measureInspectionGrid(request.grid, asks, [
            ...request.parts,
            ...request.hide,
            ...request.label,
            ...request.color.map(({ pattern }): string => pattern),
          ]),
          refresh: (): void => {},
        };
  const measured: IAutoMovieRenderInspectionMeasured[] =
    floor === null
      ? measuredMeshes.measured
      : [...measuredMeshes.measured, floor];

  // The marks the inspection adds are objects of the scene too, and never a layer.
  const group: THREE.Group = new THREE.Group();
  function readCut(): IAutoMovieMark[] {
    if (section === null || layers.size === 0) return [];
    scene.updateMatrixWorld();
    const added: Set<THREE.Object3D> = new Set();
    group.traverse((object: THREE.Object3D): void => void added.add(object));
    return markSectionLayers({
      section,
      layers: readSectionLayers(scene, layers, (
        path,
        identity,
        object,
      ): boolean =>
        added.has(object) || hiddenAt(path, identity)),
    }).filter(({ path }: IAutoMovieMark): boolean => !hidden(path));
  }
  let cut: IAutoMovieMark[] = readCut();

  admitPaths(
    drawn,
    [...measured, { anchor: scene, marks: cut, refresh: (): void => {} }],
    asks,
    identityOf,
    identify,
  );
  function selectsAt(path: string, identity: string): boolean {
    return (
      (request.parts.length === 0 ||
        request.parts.some((pattern: string): boolean =>
          matchInspectionIdentity(path, identity, pattern),
        )) &&
      !hiddenAt(path, identity)
    );
  }
  function selects(path: string): boolean {
    return selectsAt(path, identify(path));
  }
  function selectsObject(path: string, object: THREE.Object3D): boolean {
    return selectsAt(path, identityOf(object));
  }
  const anchors: Map<string, THREE.Object3D> = new Map<
    string,
    THREE.Object3D
  >();
  scene.traverse((object: THREE.Object3D): void => {
    const path: string = readRenderInspectionPath({
      root: scene,
      object,
    });
    if (!anchors.has(path)) anchors.set(path, object);
  });

  // The supplied marks a picture draws, grouped by the object their frame belongs to.
  function choose(marks: readonly IAutoMovieMark[]): IInspectionChosen {
    return chooseInspectionMarks({
      marks,
      asks,
      selects,
      hidden,
      anchors,
    });
  }
  const ownMarks: IAutoMovieMark[] = measured.flatMap(
    (set: IAutoMovieRenderInspectionMeasured): IAutoMovieMark[] =>
      set.marks.filter((mark: IAutoMovieMark): boolean => selects(mark.path)),
  );
  // The plane draws the lines, so their marks only name them.
  const wholeGrid: boolean =
    floor !== null &&
    floor.marks.some(({ kind }: IAutoMovieMark): boolean => kind !== "grid/origin") &&
    selects("grid");
  const reserved: IApplyInspectionReservedItem[] = [
    { use: "the flag", color: INSPECTION_PALETTE.flagged },
    ...(pass.surfaces ?? []).map(
      ({
        use,
        color,
      }: IAutoMovieRenderPass.ISurfaceColor): IApplyInspectionReservedItem => ({
        use,
        color,
      }),
    ),
  ];
  const style: IBuildInspectionMarksOptions = {
    stroke: request.stroke,
    xray: request.xray,
  };
  function paint(
    sets: Iterable<[THREE.Object3D | null, readonly IAutoMovieMark[]]>,
    kinds: ReadonlyMap<string, IApplyInspectionPaintKindsEntry>,
  ): IAutoMovieRenderInspectionMarkSet[] {
    return [...sets].map(
      ([anchor, marks]: [
        THREE.Object3D | null,
        readonly IAutoMovieMark[],
      ]): IAutoMovieRenderInspectionMarkSet => ({
        anchor,
        marks: marks.map(
          (mark: IAutoMovieMark): { mark: IAutoMovieMark; color: number } => ({
            mark,
            color: mark.flagged
              ? INSPECTION_PALETTE.flagged
              : kinds.get(mark.kind)!.color,
          }),
        ),
      }),
    );
  }
  const shownObjects: IAutoMovieRenderInspectionPath[] = drawn.filter(
    (entry: IAutoMovieRenderInspectionPath): boolean =>
      selectsObject(entry.path, entry.object),
  );
  const shownMeshes: AutoMovieRenderInspectionGeometry.IMeasuredMesh[] =
    meshes.filter(
      ({
        path,
        mesh,
      }: AutoMovieRenderInspectionGeometry.IMeasuredMesh): boolean =>
        selectsObject(path, mesh),
    );
  const objectPaths: string[] = [
    ...new Set<string>(
      shownObjects.map(
        (entry: IAutoMovieRenderInspectionPath): string => entry.path,
      ),
    ),
  ];
  const surfaces: IAutoMovieInspectionLegendEntry[] = surfaceLegend(
    pass,
    request.surface ? shownMeshes.length : 0,
  );

  const ledger: IInspectionLedger = createInspectionLedger();
  try {
    // Isolation: off every layer, which leaves the objects beneath as selected.
    const masks: Map<THREE.Object3D, number> = new Map<
      THREE.Object3D,
      number
    >();
    ledger.change({
      id: "isolation",
      effects: AutoMovieRenderInspectionEffect.VISIBILITY,
      restore: (): void => {
        for (const [object, mask] of masks) object.layers.mask = mask;
      },
      active: (): boolean => masks.size !== 0,
    });
    for (const { path, object } of drawn)
      if (
        !selectsObject(path, object) ||
        (!request.surface && isMesh(object))
      ) {
        masks.set(object, object.layers.mask);
        object.layers.mask = 0;
      }

    // Shade: the override owns its own failure, so the undo is recorded once it stands.
    const shade: IAutoMovieRenderModeHandle = applyRenderPass(
      scene,
      pass,
      values,
    );
    if (shade.effects === 0) ledger.own(shade.restore);
    else
      ledger.change({
        id: `shade ${request.shade}`,
        effects: shade.effects,
        restore: shade.restore,
      });

    // Colours: the meshes the request colours take their colour over the shade.
    const coloured: AutoMovieRenderInspectionGeometry.IMeasuredMesh[] =
      shownMeshes.filter(
        ({
          path,
          mesh,
        }: AutoMovieRenderInspectionGeometry.IMeasuredMesh): boolean =>
          request.color.some(({ pattern }): boolean =>
            matchInspectionIdentity(path, identityOf(mesh), pattern),
          ),
      );
    if (coloured.length !== 0)
      ledger.change({
        id: "colour",
        effects: AutoMovieRenderInspectionEffect.MATERIAL,
        restore: colorInspectionObjects({
          meshes: coloured.map(
            ({
              path,
              mesh,
            }: AutoMovieRenderInspectionGeometry.IMeasuredMesh): AutoMovieRenderInspectionMaterial.IColorObjectsMesh => ({
              path,
              identity: identityOf(mesh),
              mesh,
            }),
          ),
          shade: request.shade,
          color: request.color,
          ...(props.passes === undefined ? {} : { passes: props.passes }),
        }),
      });

    // Marks: one group at the scene root holding the measured marks and the current supplied ones.
    ledger.change({
      id: "marks",
      effects: AutoMovieRenderInspectionEffect.ADDED,
      restore: (): void => {
        scene.remove(group);
      },
      active: (): boolean => group.parent !== null,
    });
    let current: IInspectionChosen = choose(supplied);
    // A mark without its object is named on the group of the marks.
    function nameUnplaced(): void {
      clearDrawFaults(group, "mark-unplaced");
      for (const { path, anchor } of current.unplaced)
        setDrawFault(group, {
          code: "mark-unplaced", about: path,
          message: `Mark "${path}" follows "${anchor}", which no object of the scene is, so it is not drawn.`,
        });
    }
    nameUnplaced();
    let kinds: Map<string, IAutoMovieInspectionKindStyle> =
      resolveInspectionColors({
        marks: [...current.marks, ...ownMarks, ...cut],
        reserved,
        recolor: request.color,
      });
    const own: IAutoMovieRenderInspectionOverlay = buildInspectionMarks(
      paint(
        measured.map(
          (
            set: IAutoMovieRenderInspectionMeasured,
          ): [THREE.Object3D, IAutoMovieMark[]] => [
            set.anchor,
            set.marks.filter(
              (mark: IAutoMovieMark): boolean =>
                selects(mark.path) &&
                !(wholeGrid && set === floor && mark.kind !== "grid/origin"),
            ),
          ],
        ),
        kinds,
      ),
      style,
    );
    ledger.own(own.dispose);
    group.add(own.object);
    let overlay: IAutoMovieRenderInspectionOverlay = buildInspectionMarks(
      paint(current.sets, kinds),
      style,
    );
    ledger.own((): void => overlay.dispose());
    group.add(overlay.object);

    // Grid: one plane for every line of it.
    if (request.grid !== null && wholeGrid) {
      const plane: IInspectionGridPlane = createInspectionGrid(
        request.grid,
        {
          line: kinds.get("grid")?.color ?? null,
          axis: kinds.get("grid/axis")?.color ?? null,
        },
        style,
      );
      ledger.own(plane.dispose);
      group.add(plane.object);
    }

    // Underlay: the reference image on the floor, in the inspection's own group.
    if (
      request.underlay !== null &&
      underlayTexture !== null &&
      underlayPlacement !== null
    ) {
      const plane: IInspectionUnderlay = createInspectionUnderlay(
        request.underlay,
        underlayPlacement,
        underlayTexture,
      );
      ledger.own(plane.dispose);
      group.add(plane.object);
    }

    function countUndrawn(): number {
      return [group, ...group.children].reduce(
        (sum, holder): number => sum + readDrawFaults(holder).length,
        0,
      );
    }
    function attachMarks(): void {
      if (
        countUndrawn() !== 0 ||
        own.object.children.length ||
        overlay.object.children.length ||
        wholeGrid ||
        cut.length !== 0 ||
        underlayPlacement !== null
      ) {
        if (group.parent === null) scene.add(group);
      } else group.removeFromParent();
    }
    attachMarks();

    // Section: the cut and the restore of the clipping state it borrows belong to the section owner.
    const renderer: IAutoMovieRenderSectionRenderer = props.renderer ?? {
      localClippingEnabled: false,
    };
    if (section !== null)
      ledger.change({
        id: "section",
        effects: AutoMovieRenderInspectionEffect.GEOMETRY,
        restore: applyInspectionSection({
          scene,
          renderer,
          section,
        }),
      });

    // Layers: their contours lie in the plane, so the plane does not cut them.
    let contours: IAutoMovieRenderInspectionOverlay = buildInspectionMarks(
      paint([[null, cut]], kinds),
      style,
    );
    ledger.own((): void => contours.dispose());
    group.add(contours.object);

    // Labels: names stamped on the finished picture, which touch no object.
    if (request.label.length !== 0)
      ledger.change({
        id: "label",
        effects: AutoMovieRenderInspectionEffect.SCREEN,
        restore: (): void => {},
      });

    // The legend and the selection are rewritten in place whenever the supplied marks change.
    const legend: IAutoMovieInspectionLegendEntry[] = [];
    const selected: string[] = [];
    const uncoloured: number = coloured.filter(({ mesh }): boolean =>
      readDrawFaults(mesh).some(
        ({ code }): boolean => code === "colour-not-applied",
      ),
    ).length;
    function legendUndrawn(
      label: string,
      count: number,
    ): IAutoMovieInspectionLegendEntry[] {
      return count === 0
        ? []
        : [{ label, color: INSPECTION_PALETTE.flagged, count }];
    }
    function describe(): void {
      const marks: IAutoMovieMark[] = [...current.marks, ...ownMarks, ...cut];
      // One by one: a large model has more marks than a call takes arguments.
      legend.length = 0;
      for (const entry of mergeInspectionLegends([
        legendInspectionMarks(marks, kinds),
        request.grid !== null && floor !== null && wholeGrid
          ? legendInspectionGrid(request.grid, floor.marks, kinds.get("grid"))
          : [],
        surfaces,
        underlayLegend(request, underlayPlacement),
        legendUndrawn(underlay.problem ?? "", underlay.problem === null ? 0 : 1),
        legendUndrawn("marks not drawn", countUndrawn()),
        legendUndrawn(`surfaces that keep the ${request.shade} shade`, uncoloured),
      ])) legend.push(entry);
      selected.length = 0;
      for (const path of objectPaths) selected.push(path);
      for (const path of new Set<string>(
        marks.map((mark: IAutoMovieMark): string => mark.path),
      )) selected.push(path);
    }
    describe();

    let size: [number, number] | null = null;
    function update(marks?: readonly IAutoMovieMark[]): void {
      if (marks !== undefined || layers.size !== 0) {
        // Check the new marks before the current ones are released.
        const next: IInspectionChosen = marks === undefined
          ? current
          : choose(marks);
        const nextCut: IAutoMovieMark[] = readCut();
        const nextKinds: Map<string, IAutoMovieInspectionKindStyle> =
          resolveInspectionColors({
            marks: [...next.marks, ...ownMarks, ...nextCut],
            reserved,
            recolor: request.color,
          });
        const built: IAutoMovieRenderInspectionOverlay = buildInspectionMarks(
          paint(next.sets, nextKinds),
          style,
        );
        if (section !== null)
          applySectionPlanes({
            renderer,
            root: built.object,
            planes: [section],
          });
        const drawnCut: IAutoMovieRenderInspectionOverlay = buildInspectionMarks(
          paint([[null, nextCut]], nextKinds),
          style,
        );
        if (size !== null) {
          built.resize(size[0], size[1]);
          drawnCut.resize(size[0], size[1]);
        }
        overlay.dispose();
        contours.dispose();
        overlay = built;
        contours = drawnCut;
        group.add(overlay.object, contours.object);
        current = next;
        cut = nextCut;
        kinds = nextKinds;
        nameUnplaced();
        attachMarks();
        describe();
      }
      settle();
    }
    function settle(): void {
      shade.update?.();
      scene.updateMatrixWorld();
      for (const set of measured) set.refresh();
      own.update();
      overlay.update();
      contours.update();
    }
    settle();

    // The drawn marks with the objects their frames belong to, for labels and focus.
    function placed(): IInspectionPlaced[] {
      return [
        ...[...current.sets].flatMap(
          ([anchor, marks]: [
            THREE.Object3D | null,
            IAutoMovieMark[],
          ]): IInspectionPlaced[] =>
            marks.map((mark: IAutoMovieMark): IInspectionPlaced => ({ mark, anchor })),
        ),
        ...cut.map((mark: IAutoMovieMark): IInspectionPlaced => ({ mark, anchor: null })),
        ...measured.flatMap(
          (set: IAutoMovieRenderInspectionMeasured): IInspectionPlaced[] =>
            set.marks
              .filter((mark: IAutoMovieMark): boolean => selects(mark.path))
              .map(
                (mark: IAutoMovieMark): IInspectionPlaced => ({
                  mark,
                  anchor: set.anchor,
                }),
              ),
        ),
      ];
    }

    return {
      get effects(): number {
        return ledger.effects();
      },
      legend,
      selected,
      update,
      labels: (
        camera: THREE.Camera,
        width: number,
        height: number,
        scale: number,
        font?: IAutoMovieRasterLabelFont,
      ): IAutoMovieInspectionLabelPlacement =>
        placeInspectionLabels({
          boxes: measureInspectionPaths({
            objects: shownObjects,
            marks: placed(),
            choose: (path: string): boolean =>
              request.label.some((pattern: string): boolean =>
                matchInspectionIdentity(path, identify(path), pattern),
              ),
          }),
          camera,
          width,
          height,
          scale,
          ...(font === undefined ? {} : { font }),
        }),
      resize: (width: number, height: number): void => {
        if (width <= 0 || height <= 0)
          throw new Error(
            `Inspection target ${width} x ${height} is not a positive size`,
          );
        size = [width, height];
        own.resize(width, height);
        overlay.resize(width, height);
        contours.resize(width, height);
      },
      bounds: (
        focus?: IAutoMovieInspectionFocus | null,
      ): IAutoMovieRenderViewerSubjectBounds | null =>
        focus === undefined || focus === null
          ? measureInspectionBounds(scene)
          : focusRenderInspection({
              focus,
              objects: shownObjects,
              marks: placed(),
            }),
      restore: restoreSceneRenderModeOnce((): void => {
        restoreRenderModeState(ledger.steps());
        ledger.clear();
      }),
    };
  } catch (error) {
    return restoreRenderModeState(ledger.steps(), { error });
  }
}
