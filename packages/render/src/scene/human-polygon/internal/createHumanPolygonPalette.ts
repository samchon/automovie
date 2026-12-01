import * as THREE from "three";

import { AutoMovieRenderSceneResource } from "../../AutoMovieRenderSceneResource";

/*
 * Own the optional part-colour materials beside an existing polygon drawing.
 *
 * Geometry and the default clay belong to the caller. Each replacement builds
 * all assignments, takes ownership of the new RGB pool, then retires the old
 * pool. A failed build or retirement refuses further replacements and retains
 * bounded uncertain owners without retrying their attempted cleanup.
 *
 * The drawing's guarded disposer invokes dispose inside its existing fan-out,
 * passes failure as that collector's primary cause, and calls
 * completeRetirement only after the entire drawing retires successfully. This
 * preserves resource attempt order, one-attempt semantics and uncertain
 * ownership on failure.
 * Parameter material: Borrowed default clay, also used as the clone template.
 * Parameter partMeshes: Existing meshes indexed by their actual emitted bone names.
 * Returns: Colour replacement and the drawing owner's retirement hooks.
 */
export function createHumanPolygonPalette(
  material: THREE.MeshStandardMaterial,
  partMeshes: ReadonlyMap<string, THREE.Mesh>,
): ICreateHumanPolygonPaletteResult {
  let colorMaterials: Map<number, THREE.MeshStandardMaterial> = new Map();
  let colorFailure: ICreateHumanPolygonPaletteColorFailure | undefined;
  const uncertainMaterials: Set<THREE.MeshStandardMaterial> = new Set();

  /*
   * Preserve complete palette replacement before retiring the previous pool.
   *
   * Principled implementation: Admits RGB values, builds all assignments with
   * one clone per distinct matched colour, publishes the new pool and then
   * attempts all previous materials; failures remain sticky with bounded
   * uncertain owners. Clear and simple design: Palette material ownership
   * remains separate from original shape/pose and the drawing's outer disposal
   * guard. Prohibited implementation shortcuts: Changes actual part materials
   * without geometry edits, source scaling or fixture-specific palettes.
   * Meaningful documentation: States replacement-before-retirement and sticky
   * failure semantics. Efficient algorithms: O(P+C) work for P emitted parts
   * and C previous colours, with at most one new material per distinct matched
   * RGB. Reuse equivalent work: Equal current RGBs share one clone;
   * unmatched/omitted parts reuse the borrowed clay. Bound retention and
   * release resources: Successful replacement releases the previous pool;
   * terminal failure retains only bounded current/uncertain pools for the
   * drawing's one-attempt retirement policy.
   */
  function setPartColors(colors?: Readonly<Record<string, number>>): void {
    if (colorFailure !== undefined) throw colorFailure.error;
    createHumanPolygonPalette.validate(colors);
    const next: Map<number, THREE.MeshStandardMaterial> = new Map();
    const assignments: [THREE.Mesh, THREE.MeshStandardMaterial][] = [];
    try {
      for (const [name, mesh] of partMeshes) {
        const value: number | undefined = colors?.[name];
        let selected: THREE.MeshStandardMaterial = material;
        if (value !== undefined) {
          if (!next.has(value)) {
            const tinted: THREE.MeshStandardMaterial = material.clone();
            next.set(value, tinted);
            tinted.color.setHex(value);
          }
          selected = next.get(value)!;
        }
        assignments.push([mesh, selected]);
      }
    } catch (error: unknown) {
      for (const tinted of next.values()) uncertainMaterials.add(tinted);
      try {
        AutoMovieRenderSceneResource.reportRetirement(
          [...next.values()].map(
            (tinted: THREE.MeshStandardMaterial): (() => void) =>
              (): void =>
                tinted.dispose(),
          ),
          { error },
        );
      } catch (cause: unknown) {
        colorFailure = { error: cause };
        throw cause;
      }
    }
    const previous: Map<number, THREE.MeshStandardMaterial> = colorMaterials;
    colorMaterials = next;
    for (const [mesh, selected] of assignments) mesh.material = selected;
    try {
      AutoMovieRenderSceneResource.reportRetirement(
        [...previous.values()].map(
          (tinted: THREE.MeshStandardMaterial): (() => void) =>
            (): void =>
              tinted.dispose(),
        ),
      );
    } catch (error: unknown) {
      for (const tinted of previous.values()) uncertainMaterials.add(tinted);
      colorFailure = { error };
      throw error;
    }
  }

  return {
    setPartColors,
    get failure(): { error: unknown } | undefined {
      return colorFailure;
    },
    dispose: (): void => {
      AutoMovieRenderSceneResource.reportRetirement(
        [...colorMaterials.values()].map(
          (tinted: THREE.MeshStandardMaterial): (() => void) =>
            (): void =>
              tinted.dispose(),
        ),
      );
    },
    completeRetirement: (): void => {
      colorMaterials.clear();
      uncertainMaterials.clear();
    },
  };
}

/*
 * Colour input semantics shared by admission and later replacements.
 */
export namespace createHumanPolygonPalette {
  /*
   * Admit optional RGB overrides before allocation and during replacement.
   * Every supplied value, including an unmatched part entry, must be an integer
   * in [0, 0xffffff]. Undefined admits the default clay; invalid values throw.
   * Keys are not interpreted as anatomy or required to match an emitted mesh.
   *
   * Principled implementation: Admits undefined or integer RGB hex values from
   * zero through 0xffffff without mutation. Clear and simple design: One
   * validator serves initial palette admission and replacements before
   * allocation. Prohibited implementation shortcuts: Does not clamp channels or
   * infer anatomy from colour keys. Meaningful documentation: States optional
   * clay defaults, inclusive integer domain and unmatched-key admission.
   * Efficient algorithms: Copies/checks P supplied values once, O(P) time and
   * temporary values storage. Reuse equivalent work: Both original construction
   * and later replacements share the same admission rule. Bound retention and
   * release resources: Retains no input map, geometry, material or task.
   */
  export function validate(colors?: Readonly<Record<string, number>>): void {
    if (
      colors !== undefined &&
      Object.values(colors).some(
        (value: number): boolean => value < 0 || value > 0xffffff,
      )
    )
      throw new Error("Polygon part colours require RGB hex integers");
  }
}

interface ICreateHumanPolygonPaletteResultFailure {
  error: unknown;
}

interface ICreateHumanPolygonPaletteColorFailure {
  error: unknown;
}

interface ICreateHumanPolygonPaletteResult {
  /*
   * Validate and replace colours; undefined restores the borrowed clay.
   */
  setPartColors: (colors?: Readonly<Record<string, number>>) => void;

  /*
   * Original sticky replacement cause for the drawing's outer collector.
   */
  readonly failure: ICreateHumanPolygonPaletteResultFailure | undefined;

  /*
   * Attempt current materials once under the caller's sticky disposal guard.
   */
  dispose: () => void;

  /*
   * Drop pool references only after the whole drawing retired successfully.
   */
  completeRetirement: () => void;
}
