import { AutoMovieGeometryMeshFollow } from "@automovie/geometry";
import type { IAutoMovieGarmentSolver } from "@automovie/interface";

import type { IGarmentTouch } from "./IGarmentTouch";
import { prepareGarmentCarriers } from "./prepareGarmentCarriers";
import { prepareGarmentSettle } from "./prepareGarmentSettle";
import { prepareGarmentTouch } from "./prepareGarmentTouch";
import { readSheetLattice } from "./readSheetLattice";

/**
 * Prepare a skin that carries cloth into its poses: every cloth first keeps its
 * place on the skin, and then gives until its edges have their length again and
 * it lies clear of the skin and of the cloths beneath it.
 */
export const prepareGarmentCarrying: IAutoMovieGarmentSolver["prepareCarrying"] = (
  skin,
) => {
  const neutral = Float64Array.from(skin.positions);
  const sheet = AutoMovieGeometryMeshFollow.prepareSheet(skin.indices, neutral.length / 3);
  const root = AutoMovieGeometryMeshFollow.box(sheet, neutral);
  const followed: ReturnType<typeof AutoMovieGeometryMeshFollow.prepare> = AutoMovieGeometryMeshFollow.prepare(
    { ...skin, positions: neutral },
    sheet,
    root,
    readSheetLattice({ positions: neutral, indices: sheet.indices }),
  );
  if (!followed.success) return followed;
  const follow = followed.value;
  const bearer: ReturnType<typeof prepareGarmentTouch> = prepareGarmentTouch(
    sheet,
    neutral,
    skin.thickness,
    root,
  );
  /** The neutral skin without its thickness, read only while a garment is bound. */
  let middle: IGarmentTouch | undefined;
  // Every outer layer can rest on the same frozen layer. Share neutral boxes and
  // the contact reader when topology and thickness match so posing the same
  // lower layer across multiple outer layers recomputes normals and BVH once.
  const supports = new Map<ArrayLike<number>, Map<ArrayLike<number>, {
    sheet: ReturnType<typeof AutoMovieGeometryMeshFollow.prepareSheet>;
    root: ReturnType<typeof AutoMovieGeometryMeshFollow.box>;
    touches: {
      readonly base: number | undefined;
      readonly faces: ArrayLike<number> | undefined;
      readonly readers: IGarmentTouch[];
    }[];
  }>>();
  return { success: true, value: { bind } };

  function touchOf(
    { positions, indices, thickness }: IAutoMovieGarmentSolver.IObstacle,
    uses: Map<IGarmentTouch[], number>,
  ): IGarmentTouch {
    let surfaces = supports.get(positions);
    if (!surfaces) supports.set(positions, surfaces = new Map());
    let support = surfaces.get(indices);
    if (!support) {
      const sheet = AutoMovieGeometryMeshFollow.prepareSheet(indices, positions.length / 3);
      support = { sheet, root: AutoMovieGeometryMeshFollow.box(sheet, positions), touches: [] };
      surfaces.set(indices, support);
    }
    let existing = support.touches.find(
      (entry) => entry.base === thickness?.base && entry.faces === thickness?.faces,
    );
    if (!existing) {
      existing = { base: thickness?.base, faces: thickness?.faces, readers: [] };
      support.touches.push(existing);
    }
    // Two slots may share their entire neutral surface but take different
    // poses at once. Reuse a refit only across independent reads of a slot.
    const { readers } = existing;
    const slot = uses.get(readers) ?? 0;
    uses.set(readers, slot + 1);
    readers[slot] ??= prepareGarmentTouch(
      support.sheet,
      positions,
      thickness,
      support.root,
    );
    return readers[slot]!;
  }

  function bind(
    cloth: IAutoMovieGarmentSolver.ICarried,
  ): ReturnType<IAutoMovieGarmentSolver.ICarrier["bind"]> {
    const chart: Float64Array = Float64Array.from(cloth.positions);
    const anchors = new Uint32Array(chart.length / 3);
    const stated = cloth.carriers?.length
      ? prepareGarmentCarriers(sheet, neutral, anchors.length, skin.indices.length / 3, cloth.carriers)
      : undefined;
    // Binding reads the neutral surface even when a previous layer has already moved.
    bearer.pose(neutral);
    // A variable skin offset changes the closest contact but not the underlying skin.
    if (skin.thickness?.faces) middle ??= prepareGarmentTouch(sheet, neutral, undefined, root);
    const { settle, addLayer, tolerance, errors: found } = prepareGarmentSettle({
      chart,
      fabric: cloth.fabric,
      panels: cloth.panels,
      thread: cloth.thread,
      tolerance: cloth.tolerance,
      anchors,
      bearer,
      middle,
      choose: stated?.choose,
      indices: cloth.indices,
      flat: cloth.flat,
      charts: cloth.charts,
      thickness: cloth.thickness,
      stretch: cloth.stretch,
      held: cloth.held,
      ties: cloth.ties,
      under: [{ touch: bearer, gap: cloth.clearance, solid: true }],
    });
    const errors = [...stated?.errors ?? [], ...found];
    // A held opening keeps the carrier position through relaxation. Bind
    // those particles to the chosen face even when a hinge cuts a grid cell.
    const bound: ReturnType<typeof follow> = follow(chart, anchors, cloth.held, tolerance);
    if (!bound.success)
      return errors.length
        ? { success: false, errors: [...bound.errors, ...errors], value: null }
        : bound;
    // Skin that was not named never carries a particle in place of the one that was.
    if (stated?.lost) return { success: false, errors, value: null };
    // A failed binding may be retried with fresh copies of the same lower
    // layers. Only a cloth the skin can carry needs their neutral surfaces.
    const uses = new Map<IGarmentTouch[], number>();
    const beneath = cloth.under.map((layer) => touchOf(layer, uses));
    for (const [i, touch] of beneath.entries()) {
      // Ensure shared lower-layer touches read their neutral surface during binding.
      touch.pose(cloth.under[i]!.positions);
      addLayer(touch, cloth.under[i]!.clearance);
    }
    const carry = bound.value;
    const pose: IAutoMovieGarmentSolver.IBound = (
      posed,
      under,
      unturned,
      pierced,
      unresolved,
    ) => {
      bearer.pose(posed);
      for (const [i, touch] of beneath.entries()) touch.pose(under[i]!);
      const places: Float64Array = new Float64Array(chart.length);
      // A report can read another pose on this carrier. Finish using all
      // shared workspaces before delivering the reports in encounter order.
      let turns: number[] | undefined;
      let pairs: number[] | undefined;
      // The identity deformation is exact, even when barycentric sums
      // round away from the bound positions. Lower layers can still move.
      if (neutral.every((value, i) => value === posed[i])) places.set(chart);
      else carry(posed, places, unturned && ((face) => {
        (turns ??= []).push(face);
      }));
      const movement = settle(places, pierced && ((face, other) => {
        (pairs ??= []).push(face, other);
      }), bearer);
      if (unturned && turns) for (const face of turns) unturned(face);
      if (pierced && pairs)
        for (let i = 0; i < pairs.length; i += 2) pierced(pairs[i]!, pairs[i + 1]!);
      if (movement > tolerance) unresolved?.(movement, tolerance);
      return places;
    };
    return errors.length
      ? { success: false, errors, value: pose }
      : { success: true, value: pose };
  }
};
