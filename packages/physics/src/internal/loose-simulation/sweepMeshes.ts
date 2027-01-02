import { upperHypot3 } from "../clearance/upperHypot3";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import { STATE } from "../free-flight/STATE";
import { FRAME } from "../influence/FRAME";
import type { IBoxTree } from "./IBoxTree";
import type { IHoldPassCache } from "./IHoldPassCache";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseClose } from "./ILooseClose";
import type { ILooseHold } from "./ILooseHold";
import type { ILooseLapTouch } from "./ILooseLapTouch";
import type { ILooseLoad } from "./ILooseLoad";
import type { ILooseMeshShape } from "./ILooseMeshShape";
import type { ILooseMeshSpan } from "./ILooseMeshSpan";
import type { ILooseRoom } from "./ILooseRoom";
import type { ILooseRun } from "./ILooseRun";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseState } from "./ILooseState";
import type { ILooseStep } from "./ILooseStep";
import type { ILooseStrain } from "./ILooseStrain";
import type { ILooseSum } from "./ILooseSum";
import type { ILooseSweep } from "./ILooseSweep";
import type { ILooseThreadMatter } from "./ILooseThreadMatter";
import type { ILooseTouch } from "./ILooseTouch";
import type { ILooseWatch } from "./ILooseWatch";
import type { ILooseWorkspace } from "./ILooseWorkspace";
import type { IMissScratch } from "./IMissScratch";
import type { IPreparedSheetMatter } from "./IPreparedSheetMatter";
import type { ISheetScratch } from "./ISheetScratch";
import type { IThreadScratch } from "./IThreadScratch";
import { SERVES } from "./SERVES";
import { bendSheet } from "./bendSheet";
import { bindMatters } from "./bindMatters";
import { bounceMeshes } from "./bounceMeshes";
import { boundLooseLinks } from "./boundLooseLinks";
import { createCloseCollector } from "./createCloseCollector";
import { createStrained } from "./createStrained";
import { dampPoints } from "./dampPoints";
import { driveMeshes } from "./driveMeshes";
import { findMeshCrossing } from "./findMeshCrossing";
import { findRigidCrossing } from "./findRigidCrossing";
import { fitBoxTree } from "./fitBoxTree";
import { holdMeshes } from "./holdMeshes";
import { inertsOf } from "./inertsOf";
import { isBorne } from "./isBorne";
import { limitMoves } from "./limitMoves";
import { listClose } from "./listClose";
import { listNearPairs } from "./listNearPairs";
import { measurePair } from "./measurePair";
import { measurePassing } from "./measurePassing";
import { measureWay } from "./measureWay";
import { meetMeshes } from "./meetMeshes";
import { meshSweepCost } from "./meshSweepCost";
import { missMeshes } from "./missMeshes";
import { moveRigid } from "./moveRigid";
import { placeLooseLinks } from "./placeLooseLinks";
import { prepareCellSlopes } from "./prepareCellSlopes";
import { prepareNearing } from "./prepareNearing";
import { preparePointTravel } from "./preparePointTravel";
import { prepareSheetMatter } from "./prepareSheetMatter";
import { pressFacets } from "./pressFacets";
import { pressSolids } from "./pressSolids";
import { pressVolume } from "./pressVolume";
import { pullSheet } from "./pullSheet";
import { readEnd } from "./readEnd";
import { refreshWatch } from "./refreshWatch";
import { readMomenta } from "./readMomenta";
import { readMover } from "./readMover";
import { readRigidFrame } from "./readRigidFrame";
import { readSpeed } from "./readSpeed";
import { readWalls } from "./readWalls";
import { resistPasses } from "./resistPasses";
import { searchMeshes } from "./searchMeshes";
import { solveSmall } from "./solveSmall";
import { stickMeshes } from "./stickMeshes";
import { updateSheetThreadWear } from "./updateSheetThreadWear";
import { withLooseWorkspace } from "./withLooseWorkspace";
import { yieldMeshes } from "./yieldMeshes";

/** Empty Float64Array shared by sparse ILooseRoom instances. */
const EMPTY_F64: Float64Array = new Float64Array(0);

/**
 * Move all sheets and volumes through a small step, behind that of the cords and the rigid bodies.
 *
 * The speeds and all forces from outside give the places, and then each condition is met once: the stretch, the
 * shear and the bend of the sheets, the shape and the size of the volumes, the holds, what sticks, the solids, and
 * last loose matter against itself. Each counts by what it gives for its force, and moves both sides by their
 * lightness. The speeds follow from the places. So a condition may miss by what those behind it change, and
 * shorter steps make that less by their square.
 *
 * Every other step goes through the cells the other way round, from what holds them outward and back.
 *
 * @param before The state at the begin of the step.
 * @param step The step of the cords and the rigid bodies, whose state still has the sheets and volumes of the begin.
 * @param known What may meet, or `null` when nobody has searched it.
 * @param budget Operations that are left. They are counted down.
 * @param settles Whether only the place of rest is wanted. No point then goes farther in a step than a share of an
 *   edge, so that matter which begins far out of its shape comes back to it over some steps and not in one leap.
 * @param tells Whether `missed` also counts what the matter and its holds leave unmet. A frame tells only its first
 *   fault, so behind that one nobody reads it.
 * @reference Macklin, Storey, Lu, Terdiman, Chentanez, Jeschke and Müller, Small steps in physics simulation, SCA 2019.
 * @reference [Newton](https://github.com/newton-physics/newton): cloth, soft bodies and rigid bodies that give way to each other in one sweep
 */
export function sweepMeshes(
  one: ILooseCase,
  span: ILooseSpan,
  before: ILooseState,
  step: ILooseStep,
  begin: number,
  known: ILooseWatch | null,
  budget: { left: number },
  settles: boolean,
  tells: boolean = true,
): ISwept {
  return withLooseWorkspace(one.work, (workspace) =>
    project(one, span, before, step, begin, known, budget, settles, tells, workspace));
}

/** Keep the same workspace through retries and the accepted contact checks. */
function project(
  one: ILooseCase,
  span: ILooseSpan,
  before: ILooseState,
  step: ILooseStep,
  begin: number,
  known: ILooseWatch | null,
  budget: { left: number },
  settles: boolean,
  tells: boolean,
  workspace: ILooseWorkspace | undefined,
): ISwept {
  const { meshes, strung, masses, solids, carriers, movers, rigids, holds, ties, distance } = one;
  const own: ILooseMeshSpan = span.meshes!;
  const { second: end, length, state } = step;
  const work = workspace?.work;

  work?.debit("operations", ties.length + own.pins.length);
  work?.debit("traversed", 2 * (before.places.byteLength + state.speeds.byteLength + 3 * strung * 8));
  const places: Float64Array = before.places.slice();
  places.set(state.places.subarray(0, 3 * strung));
  const lightness: Float64Array = own.lightness;
  const speeds: Float64Array = state.speeds.slice();
  for (const { point } of ties)
    places.set(state.places.subarray(3 * point, 3 * point + 3), 3 * point);
  for (const { hold, point, first } of own.pins) {
    const { frame, place } = readEnd(
      one,
      first ? holds[hold]!.b : holds[hold]!.a,
      places,
      state.rigids,
      end,
    );
    places.set(place, 3 * point);
    speeds.set(frame ? readSpeed(frame, place) : [0, 0, 0], 3 * point);
  }

  // What drives them, with the drag by the speeds at the end.
  const shape: ILooseMeshShape = own.shape(end);
  const { pushes, drags, hasDrags } = driveMeshes(
    one,
    shape,
    before,
    begin,
    end,
    workspace,
  );
  const dt2: number = length * length;
  work?.debit("operations", masses.length - strung);
  if (!hasDrags) {
    for (let point: number = strung; point < masses.length; ++point) {
      const light: number = lightness[point]!;
      if (light === 0) continue;
      const p3: number = 3 * point;
      const scale: number = dt2 * light;
      places[p3] =
        before.places[p3]! + length * before.speeds[p3]! + scale * pushes[p3]!;
      places[p3 +
        1] =
        before.places[p3 +
        1]! + length * before.speeds[p3 +
        1]! + scale * pushes[p3 +
        1]!;
      places[p3 +
        2] =
        before.places[p3 +
        2]! + length * before.speeds[p3 +
        2]! + scale * pushes[p3 +
        2]!;
    }
  } else {
    workspace?.doubles(12);
    const matrix: Float64Array = new Float64Array(9);
    const goes: Float64Array = new Float64Array(3);
    for (let point: number = strung; point < masses.length; ++point) {
      const light: number = lightness[point]!;
      if (light === 0) continue;
      const d9: number = 9 * point;
      let pointHasDrag: boolean = false;
      for (let k: number = 0; k < 9; ++k) {
        if (drags[d9 + k] !== 0) {
          pointHasDrag = true;
          break;
        }
      }
      const p3: number = 3 * point;
      if (!pointHasDrag) {
        const scale: number = dt2 * light;
        places[p3] =
          before.places[p3]! + length * before.speeds[p3]! + scale * pushes[p3]!;
        places[p3 +
          1] =
          before.places[p3 +
          1]! + length * before.speeds[p3 +
          1]! + scale * pushes[p3 +
          1]!;
        places[p3 +
          2] =
          before.places[p3 +
          2]! + length * before.speeds[p3 +
          2]! + scale * pushes[p3 +
          2]!;
        continue;
      }
      const mass: number = masses[point]!;
      for (let k: number = 0; k < 9; ++k)
        matrix[k] = length * drags[d9 + k]! + (k % 4 === 0 ? mass : 0);
      for (let axis: number = 0; axis < 3; ++axis)
        goes[axis] =
          mass * before.speeds[p3 +
          axis]! + length * pushes[p3 +
          axis]!;
      solveSmall(matrix, goes);
      for (let axis: number = 0; axis < 3; ++axis)
        places[p3 + axis] = before.places[p3 + axis]! + length * goes[axis]!;
    }
  }
  for (const support of own.supports ?? []) support.drive(before, places, begin, end);
  workspace?.doubles(places.length + 3 * masses.length + (7 + 6 + 6 + 6 + 1) * rigids.length);
  work?.debit("traversed", 2 * (places.byteLength + state.rigids.byteLength));
  const predicted: Float64Array = places.slice();
  const states: Float64Array = state.rigids.slice();
  const sweep: ILooseSweep = {
    workspace,
    length,
    places,
    before: before.places,
    lightness,
    forces: new Float64Array(3 * masses.length),
    states,
    inerts: inertsOf(rigids, states, end),
    thrusts: new Float64Array(6 * rigids.length),
    moved: new Float64Array(6 * rigids.length),
  };
  /** Everything by which the small step has moved the rigid bodies. */
  const turned: Float64Array = new Float64Array(6 * rigids.length);
  /** Metres by which it has moved the surface of each since the walls were read, rounded up. */
  const shifted: Float64Array = new Float64Array(rigids.length);
  function settle(): boolean {
    let movedAny: boolean = false;
    for (const number of rigids.keys()) {
      const move: Float64Array = sweep.moved.subarray(
        6 * number,
        6 * number + 6,
      );
      if (move.every((value) => value === 0)) continue;
      moveRigid(states, number, move);
      for (let k: number = 0; k < 6; ++k) turned[6 * number + k]! += move[k]!;
      shifted[number] = upperSum(
        shifted[number]!,
        upperSum(
          upperHypot3(move[0]!, move[1]!, move[2]!),
          upperProduct(rigids[number]!.reach, upperHypot3(move[3]!, move[4]!, move[5]!)),
        ),
      );
      move.fill(0);
      movedAny = true;
    }
    return movedAny;
  }

  const back: boolean = Math.round(begin / length) % 2 !== 0;
  const activeOrders = back ? own.reversedOrders : own.orders;
  const wear: Float64Array = before.swept!.wear;
  const threadScratch: IThreadScratch = {
    lags: EMPTY_F64,
    gives: EMPTY_F64,
    ways: EMPTY_F64,
    whole: EMPTY_F64,
    beside: EMPTY_F64,
    right: EMPTY_F64,
    rim: EMPTY_F64,
    pivots: EMPTY_F64,
    pulls: EMPTY_F64,
  };
  workspace?.doubles(3 * (6 + 3 + 27) + 3 + 3 + 1);
  const strainedScratch = createStrained();
  const missScratch: IMissScratch = {
    present: createStrained(),
    past: createStrained(),
    points: [0, 0, 0],
    lags: EMPTY_F64,
    misses: EMPTY_F64,
    wanted: EMPTY_F64,
    far: EMPTY_F64,
  };
  const sheetScratch: ISheetScratch = {
    miss: missScratch,
    strained: strainedScratch,
    points: [0, 0, 0],
    all: {
      rows: [0, 1, 2],
      ways: strainedScratch.moves,
      misses: new Float64Array(3),
    },
    each: [
      {
        rows: [0],
        ways: strainedScratch.moves.subarray(0, 9),
        misses: new Float64Array(1),
      },
      {
        rows: [1],
        ways: strainedScratch.moves.subarray(9, 18),
        misses: new Float64Array(1),
      },
      {
        rows: [2],
        ways: strainedScratch.moves.subarray(18, 27),
        misses: new Float64Array(1),
      },
    ],
    alike: new Float64Array(1),
  };
  const sheetMatterCache = own.sheetMatterCache;
  const allThreadMatters: (readonly (ILooseThreadMatter | null)[])[] = new Array(
    meshes!.sheets.length,
  );
  const allSingleMasks: Uint8Array[] = new Array(meshes!.sheets.length);
  const allGives: IPreparedSheetMatter["gives"][] = new Array(
    meshes!.sheets.length,
  );
  const allBends: IPreparedSheetMatter["bends"][] = new Array(
    meshes!.sheets.length,
  );
  for (let number: number = 0; number < meshes!.sheets.length; ++number) {
    const sheet = meshes!.sheets[number]!;
    const now = shape.sheets[number]!;
    const stays: Float64Array = wear.subarray(
      sheet.wear,
      sheet.wear + 3 * now.areas.length,
    );
    const cached = sheetMatterCache[number] ?? null;
    let prepared: IPreparedSheetMatter;
    if (cached !== null && cached.shape === now) {
      prepared = cached.prepared;
    } else {
      work?.debit("operations");
      prepared = prepareSheetMatter(sheet, now, work);
      sheetMatterCache[number] = { shape: now, prepared };
    }
    work?.debit("operations", now.threads.length);
    updateSheetThreadWear(sheet, now, prepared, stays);
    allThreadMatters[number] = prepared.matters;
    allSingleMasks[number] = prepared.singleMask;
    allGives[number] = prepared.gives;
    allBends[number] = prepared.bends;
  }
  let allIsotropicMiss: boolean = true;
  let initialSheetMiss: number = 0;
  const sheetMiss: { value: number } = { value: -1 };
  const strains: readonly ILooseStrain[] = meshes!.sheets.map(
    (sheet, number) => {
      const now = shape.sheets[number]!;
      const { cells } = activeOrders[sheet.matter]!;
      const bends: IPreparedSheetMatter["bends"] = allBends[number];
      if (bends) bendSheet(sweep, sheet, now, cells, bends);
      sheetMiss.value = -1;
      const strained = pullSheet(
        sweep,
        sheet,
        now,
        wear,
        activeOrders,
        distance,
        budget,
        settles,
        undefined,
        allThreadMatters[number],
        threadScratch,
        sheetScratch,
        allSingleMasks[number],
        allGives[number],
        sheetMiss,
      );
      if (sheetMiss.value >= 0) {
        if (sheetMiss.value > initialSheetMiss)
          initialSheetMiss = sheetMiss.value;
      } else allIsotropicMiss = false;
      return strained;
    },
  );
  const gradients = meshes!.volumes.map(({ wear: from }, number) => {
    const { slopes, sizes, volume } = shape.volumes[number]!;
    return prepareCellSlopes(
      slopes,
      wear.subarray(from, from + 9 * sizes.length),
      tells || volume.yields !== undefined,
      workspace,
    );
  });
  const sizes: readonly Float64Array[] = meshes!.volumes.map(
    ({ matter }, number) => {
      const now = shape.volumes[number]!;
      return pressVolume(
        sweep,
        now,
        gradients[number]!,
        activeOrders[matter]!.cells,
        settles ? 0 : (now.volume.retardation ?? 0) / length,
      );
    },
  );
  const hasOrthotropic: boolean = meshes!.sheets.some((sheet) =>
    sheet.fabrics.some(({ contraction }) => contraction === null),
  );
  const mayRepeat: boolean = hasOrthotropic &&
    own.holds.length > 0 &&
    budget.left > 0;
  // Reactions decide breakage only. Keep the same projections, per-pass loads
  // and rollback for permanent holds and for the first step after a jump.
  const saveLoads: boolean = mayRepeat && !before.jumped && own.holds.some((hold) => holds[hold]!.breaks !== null);
  if (saveLoads) workspace?.doubles(6 * holds.length);
  const holdTotals: Float64Array | undefined = saveLoads
    ? new Float64Array(6 * holds.length)
    : undefined;
  const holdCache: IHoldPassCache | undefined = mayRepeat
    ? { openings: new Map(), targets: new Map() }
    : undefined;
  const holdingFirst = holdMeshes(
    one,
    sweep,
    own.holds,
    before,
    begin,
    end,
    holdTotals,
    !mayRepeat,
    holdCache,
  );
  const holdLoads: ILooseLoad[] = [...holdingFirst.loads];
  const holdParted: number[] = [...holdingFirst.parted];
  settle();
  // Coupled XPBD re-projection when orthotropic sheets with holds or isolated single-warp triangles leave strain above tolerance.
  let knownSheetMiss: number =
    !mayRepeat && own.holds.length === 0 && allIsotropicMiss
      ? initialSheetMiss
      : -1;
  if (mayRepeat) {
    const sheetsOnly = { sheets: meshes!.sheets, volumes: [] as const };
    const shapeOnly = { sheets: shape.sheets, volumes: [] as const };
    let miss: number = missMeshes(
      sheetsOnly,
      shapeOnly,
      activeOrders,
      sweep,
      wear,
      { strains, sizes: [] },
      settles,
      allThreadMatters,
      missScratch,
      allSingleMasks,
    );
    let backupBytes: number = 0;
    let savedPlaces: Float64Array | null = null;
    let savedForces: Float64Array | null = null;
    let savedStates: Float64Array | null = null;
    let savedThrusts: Float64Array | null = null;
    let savedTurned: Float64Array | null = null;
    let savedHoldTotals: Float64Array | null = null;
    let savedStrains: readonly { readonly cells: Float64Array; readonly threads: readonly Float64Array[] }[] | null = null;
    for (
      let pass: number = 1;
      miss > distance && pass < 8 && budget.left > 0;
      ++pass
    ) {
      work?.debit("operations");
      if (workspace && savedPlaces === null) {
        const size = places.length + sweep.forces.length + states.length +
          sweep.thrusts.length + turned.length + (holdTotals?.length ?? 0) +
          strains.reduce((n, s) => n + s.cells.length + s.threads.reduce((m, t) => m + t.length, 0), 0);
        workspace.doubles(size);
        backupBytes = 2 * size * Float64Array.BYTES_PER_ELEMENT;
      }
      work?.debit("traversed", backupBytes);
      if (savedPlaces === null) {
        savedPlaces = places.slice();
        savedForces = sweep.forces.slice();
        savedStates = states.slice();
        savedThrusts = sweep.thrusts.slice();
        savedTurned = turned.slice();
        savedHoldTotals = holdTotals ? holdTotals.slice() : null;
        savedStrains = strains.map((s) => ({
          cells: s.cells.slice(),
          threads: s.threads.map((t) => t.slice()),
        }));
      } else {
        savedPlaces.set(places);
        savedForces!.set(sweep.forces);
        savedStates!.set(states);
        savedThrusts!.set(sweep.thrusts);
        savedTurned!.set(turned);
        if (holdTotals && savedHoldTotals) savedHoldTotals.set(holdTotals);
        for (let i: number = 0; i < strains.length; ++i) {
          savedStrains![i]!.cells.set(strains[i]!.cells);
          for (let j: number = 0; j < strains[i]!.threads.length; ++j)
            savedStrains![i]!.threads[j]!.set(strains[i]!.threads[j]!);
        }
      }
      const savedHoldLoadsLen: number = holdLoads.length;
      for (let number: number = 0; number < meshes!.sheets.length; ++number) {
        const sheet = meshes!.sheets[number]!;
        const now = shape.sheets[number]!;
        budget.left -= meshSweepCost(now.mesh.cells.length, 0, now.count, 0);
        pullSheet(
          sweep,
          sheet,
          now,
          wear,
          activeOrders,
          distance,
          budget,
          settles,
          strains[number]!,
          allThreadMatters[number],
          threadScratch,
          sheetScratch,
          allSingleMasks[number],
          allGives[number],
        );
      }
      const more = holdMeshes(
        one,
        sweep,
        own.holds,
        before,
        begin,
        end,
        holdTotals,
        false,
        holdCache,
      );
      for (let i: number = 0; i < more.loads.length; ++i)
        holdLoads.push(more.loads[i]!);
      settle();
      const next: number = missMeshes(
        sheetsOnly,
        shapeOnly,
        activeOrders,
        sweep,
        wear,
        { strains, sizes: [] },
        settles,
        allThreadMatters,
        missScratch,
        allSingleMasks,
      );
      if (next > miss) {
        work?.debit("traversed", backupBytes);
        places.set(savedPlaces);
        sweep.forces.set(savedForces!);
        states.set(savedStates!);
        sweep.thrusts.set(savedThrusts!);
        turned.set(savedTurned!);
        if (holdTotals && savedHoldTotals) holdTotals.set(savedHoldTotals);
        holdLoads.length = savedHoldLoadsLen;
        for (let i: number = 0; i < strains.length; ++i) {
          strains[i]!.cells.set(savedStrains![i]!.cells);
          for (let j: number = 0; j < strains[i]!.threads.length; ++j)
            strains[i]!.threads[j]!.set(savedStrains![i]!.threads[j]!);
        }
        break;
      }
      if (next >= miss * (1 - 1 / 128)) break;
      miss = next;
    }
    knownSheetMiss = miss;
    // Evaluate breaking once per hold against the total accumulated reaction over all passes.
    if (!before.jumped && holdTotals) {
      for (let i: number = 0; i < own.holds.length; ++i) {
        const hold: number = own.holds[i]!;
        const at: number = 6 * hold;
        if (
          !isBorne(
            holds[hold]!.breaks,
            holdTotals.subarray(at, at + 3),
            holdTotals.subarray(at + 3, at + 6),
          )
        )
          holdParted.push(hold);
      }
    }
  }
  const holding = { loads: holdLoads, parted: holdParted };
  let cachedSpacing: number = -1;
  function spacingOf(): number {
    if (cachedSpacing < 0) {
      work?.debit("operations", meshes!.edges.length / 2);
      cachedSpacing = meanEdge(meshes!.edges, before.places);
    }
    return cachedSpacing;
  }
  /** Shorten each way to the most that a step may go. */
  function leash(): void {
    const stepLimit: number = LEAP * spacingOf();
    work?.debit("operations", masses.length - strung);
    for (let point: number = strung; point < masses.length; ++point) {
      if (lightness[point] === 0) continue;
      const dist: number = wayOf(before.places, places, point, 0, 0, 0);
      if (dist <= stepLimit) continue;
      const share: number = stepLimit / dist;
      const at: number = 3 * point;
      places[at] =
        before.places[at]! + share * (places[at]! -
        before.places[at]!);
      places[at +
        1] =
        before.places[at +
        1]! + share * (places[at +
        1]! -
        before.places[at +
        1]!);
      places[at +
        2] =
        before.places[at +
        2]! + share * (places[at +
        2]! -
        before.places[at +
        2]!);
    }
  }
  if (settles) leash();

  work?.debit("operations", 2 * solids.length);
  workspace?.doubles(2 * FRAME * solids.length);
  const frames: readonly (readonly [Float64Array, Float64Array])[] = solids.map(
    ({ rigid, shift }, solid) => (rigid < 0
      ? [
          readMover(movers[carriers[solid]!]!, null, begin, "right"),
          readMover(movers[carriers[solid]!]!, null, end, "left"),
        ]
      : [
          readRigidFrame(one, before.rigids, rigid, begin, shift),
          readRigidFrame(one, states, rigid, end, shift, "left"),
        ]),
  );
  // What cords have there stays, and what sheets and volumes have is found anew.
  const kept: ILooseRun["kept"] = { marks: new Map() };
  for (const [slot, mark] of state.marks)
    if (slot < strung * solids.length || slot >= masses.length * solids.length)
      kept.marks.set(slot, mark);
  const room: ILooseRoom = known?.room ?? {
    gaps: EMPTY_F64,
    spots: EMPTY_F64,
    points: new Map(),
    facets: new Map(),
    ...(settles && solids.length > 0 && rigids.length === 0 && { frontiers: new Map() }),
  };
  const sharedPoses: Float64Array | undefined =
    one.links && solids.length > 0 && own.walls.size > 0
      ? placeLooseLinks(one, places, states, end)
      : undefined;
  const sharedSolidBoxes: Float64Array | undefined =
    sharedPoses !== undefined
      ? boundLooseLinks(one, places, states, end, sharedPoses, solids.length)
      : undefined;
  const sharedSolidTree: IBoxTree | null = sharedSolidBoxes !== undefined
    ? fitBoxTree(own.solidTreeCache, sharedSolidBoxes)
    : null;
  const run: ILooseRun = {
    one,
    meshes: own,
    sweep,
    from: before,
    kept,
    end,
    frames,
    radii: before.swept!.radii,
    room,
    left: new Map(),
    glues: [...before.swept!.glues],
    touches: new Map(),
    laps: new Map(),
    bounces: [],
    loosened: [],
    unlapped: [],
    poses: sharedPoses,
    solidBoxes: sharedSolidBoxes,
    solidTree: sharedSolidTree,
  };
  // Reuse stepLoose's near bound for rigids/cords and add O(S + P_mesh) bound for mesh points.
  const meshNear: number = listNearPairs(
    one,
    { pairs: [], meets: [] },
    before,
    frames.map(([first]) => first),
    begin,
    length,
    {
      pointStart: strung,
      pointEnd: masses.length,
      includeRigids: step.near === undefined,
    },
  ).near;
  const swift: number = step.near !== undefined
    ? Math.max(step.near, meshNear)
    : meshNear;
  // On the way to a rest all speeds are taken again and again, so they do not tell how far a point goes. There what the
  // conditions have moved it counts too, and what one layer may push the next by.
  const quick: number = settles
    ? upperSum(upperSum(swift, measureMost(predicted, places, 0, 0, 0)), 2 * own.maxRadius)
    : swift;
  // What drives a point can carry it farther than its speed at the begin tells. How far all went up to here is known.
  // A rest iteration can approach a wall by the whole displacement from
  // the previous state, even when the correction to the predictor is small.
  // Use that reach for the contact search before any response.
  const boundNearing: ReturnType<typeof prepareNearing> | null = own.pairCount > 0
    ? prepareNearing(one, before, begin, end, { first: strung, last: masses.length, rigids: false })
    : null;
  const ahead: number = boundNearing?.({ places, speeds: null, rigids: states }) ?? 0;
  const near: number = ahead > quick ? upperSum(ahead, distance) : quick;
  // Only time steps have an interpolated path to check after projection.
  // Rest iterations can reset rates and extrapolate positions.
  if (!settles && boundNearing) workspace?.doubles(places.length);
  const met: Float64Array | null = !settles && boundNearing ? places.slice() : null;
  shifted.fill(0);
  if (settles) workspace?.doubles(places.length);
  const stood: Float64Array = settles ? places.slice() : predicted;
  const { pairs, readings } = readWalls(
    one,
    own,
    places,
    states,
    end,
    near,
    room,
    sharedPoses,
    sharedSolidBoxes,
    sharedSolidTree,
  );
  stickMeshes(run, pairs, readings);
  pressSolids(run, pairs, readings);
  if (settle() && one.links && solids.length > 0 && own.walls.size > 0) {
    // Cloth pushed one or more dynamic rigid bodies; refresh poses, solid AABBs, and BVH before pressFacets.
    run.poses = placeLooseLinks(one, places, states, end);
    run.solidBoxes = boundLooseLinks(one, places, states, end, run.poses, solids.length);
    run.solidTree = fitBoxTree(own.solidTreeCache, run.solidBoxes);
  }
  const checkFacets = pressFacets(run);
  if (settles) leash();

  /** The farthest way of a point between two lists of places, beyond a way that all go. */
  function measureMost(
    from: Float64Array,
    to: Float64Array,
    cx: number,
    cy: number,
    cz: number,
  ): number {
    let most: number = 0;
    const pts = meshes!.points;
    work?.debit("operations", pts.length);
    for (let i: number = 0; i < pts.length; ++i) {
      const at = 3 * pts[i]!;
      const d = upperHypot3(
        residual(from[at]!, to[at]!, cx),
        residual(from[at + 1]!, to[at + 1]!, cy),
        residual(from[at + 2]!, to[at + 2]!, cz),
      );
      if (d > most) most = d;
    }
    return most;
  }
  // Any shared translation cancels between the two surfaces. Bound the
  // remaining motion on each side before deciding to reuse the pair list.
  function residual(a: number, b: number, shift: number): number {
    if (shift === 0) return b >= a ? upperSum(b, -a) : upperSum(a, -b);
    return Math.max(upperSum(upperSum(b, -a), -shift), upperSum(upperSum(a, -b), shift));
  }
  bindMatters(one, own.crosses, own.searchCache);
  const { asks, groups } = own.searchCache;
  /**
   * For each group the farthest way of one of its points, beyond a way that all of it go. What goes together brings
   * no two of it nearer, and no pair joins two groups.
   */
  function measureApart(from: Float64Array, to: Float64Array, snapshot = false): Float64Array {
    const { points } = meshes!;
    const { owners } = one;
    const size: number = one.matters.length;
    work?.debit("operations", 2 * points.length);
    const shifts: Float64Array = new Float64Array(3 * size);
    const counts: Int32Array = new Int32Array(size);
    for (let i: number = 0; i < points.length; ++i) {
      const matter: number = owners[points[i]!]!;
      if (!snapshot && !asks![matter]) continue;
      const group: number = groups![matter]!;
      const at: number = 3 * points[i]!;
      for (let k: number = 0; k < 3; ++k) shifts[3 * group + k]! += to[at + k]! - from[at + k]!;
      ++counts[group]!;
    }
    // Any shift bounds the way, so none is taken out where the sum overflowed.
    for (let k: number = 0; k < shifts.length; ++k) {
      const count: number = counts[Math.floor(k / 3)]!;
      shifts[k] = count > 0 && Math.abs(shifts[k]!) < Infinity ? shifts[k]! / count : 0;
    }
    const most: Float64Array = new Float64Array(size);
    for (let i: number = 0; i < points.length; ++i) {
      const matter: number = owners[points[i]!]!;
      if (!snapshot && !asks![matter]) continue;
      const group: number = groups![matter]!;
      const at: number = 3 * points[i]!;
      const d: number = upperHypot3(
        residual(from[at]!, to[at]!, shifts[3 * group]!),
        residual(from[at + 1]!, to[at + 1]!, shifts[3 * group + 1]!),
        residual(from[at + 2]!, to[at + 2]!, shifts[3 * group + 2]!),
      );
      if (d > most[group]!) most[group] = d;
    }
    return most;
  }
  const largest = (ways: Float64Array): number => ways.reduce((most, value) => Math.max(most, value), 0);
  const going: Float64Array = measureApart(before.places, places);
  const way: number = largest(going);
  // A pair counts in this step when its gap is no more than its thickness and the way of both sides. So a list tells
  // all of them while what a point has gone since the search and this way are no more than its slack. It serves for
  // several steps, but never looks farther ahead than a half of an edge on each side. So it holds a few pairs for each
  // edge however fast a point goes. One that looks more than twice as far as this step asks is made anew: every step
  // reads all of a list, and a search reads once what the boxes leave.
  const loSlack: number = way + distance;
  const hiSlack: number = SERVES * way + distance;
  let slack: number = -1;
  const slackFits: boolean = known !== null && (
    known.slack <= 2 * loSlack
      ? true
      : known.slack > 2 * hiSlack
        ? false
        : known.slack <= 2 * (slack = way + Math.min((SERVES - 1) * way, spacingOf() / 2) + distance)
  );
  const moved: Float64Array | null = slackFits
    ? measureApart(known!.places, before.places, true)
    : null;
  // The snapshot includes points without current partners. Their drift
  // can invalidate their own places, but never another group's pairs.
  const stale: readonly boolean[] | null = moved && asks!.map((_, matter) =>
    !(upperSum(moved[groups![matter]!]!, going[groups![matter]!]!) <= known!.slack));
  /** Largest way since the search among the groups that keep their pairs. */
  let drift: number = 0;
  let keeps: boolean = false;
  let reaches: boolean = true;
  for (let matter: number = 0; stale && matter < stale.length; ++matter) {
    if (!asks![matter]) continue;
    const group: number = groups![matter]!;
    if (stale[matter]) reaches &&= going[group]! <= known!.slack;
    else {
      keeps = true;
      drift = Math.max(drift, moved![group]!);
    }
  }
  const reuseWatch: boolean = stale !== null && !stale.includes(true);
  let watch: ILooseWatch;
  let close: readonly ILooseClose[];
  if (stale && (reuseWatch || (keeps && reaches))) {
    watch = reuseWatch ? known! : refreshWatch(one, own, known!, before.places, stale);
    budget.left -= meshSweepCost(
      meshes!.facets.length,
      own.pairCount,
      masses.length - strung,
      (watch.corners.length + watch.edges.length) / 2,
    );
    close = listClose(run, watch, way, drift);
  } else {
    drift = 0;
    if (slack < 0)
      slack = way + Math.min((SERVES - 1) * way, spacingOf() / 2) + distance;
    const collector = createCloseCollector(run, way);
    watch = {
      ...searchMeshes(
        one,
        own,
        before.places,
        slack,
        collector,
      ),
      room,
    };
    budget.left -= meshSweepCost(
      meshes!.facets.length,
      own.pairCount,
      masses.length - strung,
      (watch.corners.length + watch.edges.length) / 2,
    );
    work?.debit("operations", (watch.corners.length + watch.edges.length) / 2);
    close = collector.close;
  }
  meetMeshes(run, close);
  resistPasses(run);
  const { closes, cut } = limitMoves(sweep, close);
  settle();
  // A point that went beyond what is near may have gone through a solid unseen.
  const farthest: number = near > 0 && own.pairCount > 0
    ? measureMost(stood, places, 0, 0, 0) / near
    : 0;

  work?.debit("operations", masses.length + rigids.length);
  for (let point: number = strung; point < masses.length; ++point)
    if (lightness[point] > 0)
      for (
      let k: number = 3 *
      point;
      k < 3 * point + 3;
      ++k
    )
      speeds[k] = (places[k] -
      before.places[k]) / length;
  let shoved: boolean = turned.some((value) => value !== 0);
  for (let k: number = 0; k < 3 * strung; ++k) {
    if (places[k] === state.places[k]) continue;
    speeds[k] += (places[k] - state.places[k]) / length;
    shoved = true;
  }
  for (const number of rigids.keys())
    for (let k: number = 0; k < 6; ++k)
    states[STATE * number +
    7 +
    k] += turned[6 * number +
    k] / length;
  const bounced: boolean = bounceMeshes(run, speeds, states);
  if (!settles)
    for (const support of own.supports ?? []) support.check(places, end);
  shoved ||= bounced;
  const led: readonly boolean[] = own.led;
  for (const { points, damping } of meshes!.groups) {
    work?.debit("operations", points.length);
    dampPoints(damping, points, masses, led, places, speeds, length);
  }

  // A wall that was left out was farther than `near` from where a point stood when it was read. So the ways of both over
  // the whole step and what moved them behind that reading have to stay below it.
  let unseen: number = 0;
  let facetPassing: ILooseStep["facetPassing"];
  if (boundNearing && met) {
    const since: number = upperSum(measureMost(met, places, 0, 0, 0), Math.max(0, ...shifted));
    const accepted: number = boundNearing({ places, speeds, rigids: states });
    const nearing: number = upperSum(accepted, since);
    let motion: ReturnType<typeof preparePointTravel> | undefined;
    const path = () => {
      motion ??= preparePointTravel(one, before, { places, speeds }, frames, begin, end);
      return motion;
    };
    if (nearing === Infinity) unseen = Infinity;
    else if (nearing > near) unseen = nearing / near;
    else if (checkFacets && step.way <= 1)
      facetPassing = checkFacets(begin, accepted, path, budget) ?? undefined;
    // One that is listed is read at its end alone, so it may lie behind a thin solid there.
    if (!facetPassing && unseen <= 1 && step.way <= 1 && pairs.length)
      unseen = Math.max(unseen, measurePassing(one, pairs, readings, before, path, frames, begin, since, nearing, budget));
  }
  // A later projection or rebound can change just the tangent at the end.
  // Check the original list against the accepted cubic, including its horizon.
  const rigidMoved = turned.some((value) => value !== 0) ||
    (bounced && states.some((value, k) => value !== state.rigids[k]));
  let cordMoved: boolean = false;
  if (span.pairs.length && !rigidMoved)
    for (let k: number = 0; k < 3 * strung; ++k)
      if (places[k] !== state.places[k] || speeds[k] !== state.speeds[k]) {
        cordMoved = true;
        break;
      }
  let rigidCrossing = step.rigidCrossing;
  if (cordMoved || (rigidMoved && span.meets.length + span.pairs.length > 0)) {
    const listed: number = step.near ?? swift;
    if (rigidMoved && step.meetGaps) workspace?.doubles(rigids.length + one.movers.length);
    const surfaces = rigidMoved && step.meetGaps ? new Float64Array(rigids.length + one.movers.length) : undefined;
    const nearing: number =
      prepareNearing(one, before, begin, end, { first: 0, last: strung, rigids: true }, surfaces)({ places, speeds, rigids: states });
    if (nearing === Infinity) unseen = Infinity;
    else if (nearing > listed && (rigidMoved || (step.pairGaps?.length ?? 0) < span.pairs.length))
      unseen = Math.max(unseen, nearing / listed);
    if (surfaces && step.meetGaps && step.way <= 1 && unseen <= 1) {
      rigidCrossing = findRigidCrossing(one, step.meetGaps, step.hits, before.rigids, states, begin, end, surfaces, budget) ?? undefined;
      unseen = Math.max(unseen, rigidCrossing?.way ?? 0);
    }
    if (step.pairGaps && step.way <= 1 && unseen <= 1)
      unseen = Math.max(unseen, measureWay(
        one, { near: listed, pairs: step.pairGaps, meets: [] },
        before, { places, speeds, rigids: states }, frames, begin, end, nearing, step.touches,
      ));
  }

  const meshCrossing = !settles && own.crosses.size && step.way <= 1 && unseen <= 1 && !facetPassing && closes <= 1 && farthest <= 1
    ? findMeshCrossing(
        run, places, { initial: before.speeds, final: speeds, start: begin, end },
        largest(measureApart(before.places, places)), { watch, drift, way, close }, budget,
      )
    : null;
  let missing: number = 0;
  if (tells) {
    const canReuseSheetMiss: boolean =
      knownSheetMiss >= 0 &&
      meshes!.volumes.length === 0 &&
      pairs.length === 0 &&
      before.swept!.glues.length === 0 &&
      run.glues.length === 0 &&
      (own.walls.size === 0 || own.solids.every((s) => s === null)) &&
      close.length === 0 &&
      own.passes.size === 0 &&
      !settles;
    missing = canReuseSheetMiss
      ? knownSheetMiss
      : missMeshes(meshes!, shape, own.orders, sweep, wear, {
          strains,
          sizes,
          gradients,
        }, settles, allThreadMatters, missScratch, allSingleMasks);
    for (const index of own.pairsHeld ?? []) {
      const { a, b, gap }: ILooseHold = holds[index]!;
      if (gap !== undefined)
        missing =
          Math.max(missing, Math.abs(measurePair(places, a.points[0]!, b.points[0]!) - gap));
    }
  }
  const depth: number = [...run.touches.values()].reduce(
    (most, sum) => Math.max(most, sum.depth),
    0,
  );
  /** What something that leads receives from a point that goes with it: all that the point itself does not take. */
  function borne(point: number): readonly [number, number, number] {
    const [x, y, z]: readonly number[] = [0, 1, 2].map((axis) => {
      const drag: number = hasDrags
        ? [0, 1, 2].reduce(
            (sum, k) => sum + drags[9 * point + 3 * axis + k]! * speeds[3 * point + k]!,
            0,
          )
        : 0;
      return sweep.forces[3 * point + axis]! + pushes[3 * point + axis]! - drag - (masses[point]! * (speeds[3 * point + axis]! - before.speeds[3 * point + axis]!)) / length;
    });
    return [x, y, z];
  }
  function placeOf(point: number): readonly [number, number, number] {
    return [places[3 * point], places[3 * point + 1], places[3 * point + 2]];
  }
  const loads: ILooseLoad[] = [...holding.loads];
  const parted: number[] = [...step.parted, ...holding.parted];
  for (const { point, mover } of ties)
    if (point >= strung)
    loads.push({ statement: -1, mover, rigid: -1, force: borne(point), point: placeOf(point) });
  for (const { hold, point, first } of own.pins) {
    const { statement, breaks, a, b } = holds[hold];
    const force: readonly [number, number, number] = borne(point);
    loads.push({
      statement,
      mover: (first ? b : a).mover,
      rigid: -1,
      force,
      point: placeOf(point),
    });
    if (!before.jumped && !isBorne(breaks, force, [0, 0, 0])) parted.push(hold);
  }
  const gone: Uint8Array = state.parted.slice();
  for (const hold of parted) gone[hold] = 1;

  /** The sum over all places as one push at their middle. */
  function meanOf(
    { force, moment, place, normal, approach, size, arrival }: ILooseSum,
  ): { readonly place: readonly [number, number, number]; readonly moment: readonly [number, number, number]; readonly normal: readonly [number, number, number]; readonly approach: readonly [number, number, number] } {
    const [middle, out, goes]: readonly (readonly number[])[] = size === 0 && arrival
      ? [arrival.place, arrival.normal, arrival.approach]
      : [place, normal, approach].map((values: readonly number[]): number[] =>
          values.map((value: number): number => (size > 0 ? value / size : 0)),
        );
    const wide: number = Math.sqrt(out[0] * out[0] + out[1] * out[1] + out[2] * out[2]) ||
      1;
    return {
      place: [middle[0], middle[1], middle[2]],
      normal: [out[0] / wide, out[1] / wide, out[2] / wide],
      approach: [goes[0], goes[1], goes[2]],
      moment: [
        moment[0] - middle[1] * force[2] + middle[2] * force[1],
        moment[1] - middle[2] * force[0] + middle[0] * force[2],
        moment[2] - middle[0] * force[1] + middle[1] * force[0],
      ],
    };
  }
  const touches: readonly ILooseTouch[] = [...run.touches].map(
    ([{ matter: cord, solid, kind, rule }, sum]): ILooseTouch => {
      const { place, moment, normal, approach } = meanOf(sum);
      return {
        pair: { item: -1, points: [], solid, cord, slot: -1, rule, kind },
        depth: sum.depth,
        anchor: [0, 0, 0],
        strikes: sum.strikes,
        slides: false,
        turns: false,
        normal,
        approach,
        load: {
          statement: rule.statement,
          mover: rule.still === 1 ? -1 : carriers[solid],
          rigid: rule.still === 1 ? -1 : solids[solid].rigid,
          force: sum.force,
          moment,
          point: place,
        },
      };
    },
  );
  const laps: readonly ILooseLapTouch[] = [...run.laps].map(
    ([cross, sum]): ILooseLapTouch => {
      const { place, normal, approach } = meanOf(sum);
      return {
        pair: {
          a: -1,
          b: -1,
          cross,
          last: null,
          gone: false,
        },
        depth: sum.depth,
        anchor: [0, 0, 0],
        feet: [0, 0],
        strikes: sum.strikes,
        slides: false,
        turns: false,
        place,
        normal,
        approach,
        force: sum.force,
      };
    },
  );

  const momenta: Float64Array = shoved
    ? readMomenta(rigids, states, end)
    : state.momenta;
  const yielded: Float64Array = yieldMeshes(
    meshes!,
    shape,
    places,
    wear,
    gradients,
  );
  const radii: Float64Array = before.swept!.radii.some(
    (radius, point) => radius < one.radii[point],
  )
    ? grow(one.radii, before.swept!.radii, close)
    : before.swept!.radii;
  return {
    watch,
    step: {
      ...step,
      ...(step.pairGaps ? { pairGaps: undefined } : {}),
      ...(step.meetGaps ? { meetGaps: undefined } : {}),
      ...(rigidCrossing ? { rigidCrossing } : {}),
      touches: [...step.touches, ...touches],
      laps: [...step.laps, ...laps],
      parted,
      depth: Math.max(step.depth, depth),
      loosened: [...step.loosened, ...run.loosened],
      unlapped: [
        ...step.unlapped,
        ...run.unlapped.map(({ key, place }) => ({ cross: own.crosses.get(key)!, place })),
      ],
      ...(facetPassing ? { facetPassing } : {}),
      ...(meshCrossing ? { meshCrossing } : {}),
      way: Math.max(step.way, closes, farthest, unseen, facetPassing || meshCrossing ? 2 : 0),
      missed: Math.max(missing, cut),
      loads: [...step.loads, ...loads, ...touches.map(({ load }) => load)],
      meshLoadStart: step.loads.length,
      state: {
        ...state,
        ...kept,
        places,
        speeds,
        before: before.places,
        past: before.speeds,
        parted: gone,
        rigids: states,
        momenta,
        ...(shoved ? { step: 0, rigidsBefore: states, momentaBefore: momenta } : {}),
        swept: {
          ...before.swept!,
          wear: yielded,
          radii,
          glues: run.glues,
          lips: before.swept!.lips.filter(([a, b]) => !isOpen(a, b)),
        },
      },
    },
  };

  /** Whether both sides of a cut were once as far apart as their thickness. */
  function isOpen(a: number, b: number): boolean {
    return edgeLength(places, a, b) > one.radii[a] + one.radii[b];
  }
}

/** Share of an edge that a point goes at most in a step that only looks for rest. A guess. */
const LEAP: number = 1 / 4;

/** How far a point goes between two lists of places, beyond a way that all go. */
function wayOf(
  from: Float64Array,
  to: Float64Array,
  point: number,
  cx: number,
  cy: number,
  cz: number,
): number {
  const at: number = 3 * point;
  const dx: number = to[at]! - from[at]! - cx;
  const dy: number = to[at + 1]! - from[at + 1]! - cy;
  const dz: number = to[at + 2]! - from[at + 2]! - cz;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

/** Mean length of edges, each given by its two points. */
function meanEdge(edges: Uint32Array, places: Float64Array): number {
  let sum: number = 0;
  for (let at: number = 0; at < edges.length; at += 2)
    sum += edgeLength(places, edges[at]!, edges[at + 1]!);
  return (2 * sum) / edges.length;
}

function edgeLength(places: Float64Array, a: number, b: number): number {
  const dx: number = places[3 * a]! - places[3 * b]!;
  const dy: number = places[3 * a + 1]! - places[3 * b + 1]!;
  const dz: number = places[3 * a + 2]! - places[3 * b + 2]!;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

/** What a small step over the sheets and volumes found. */
interface ISwept {
  /** The step with everything that they do in it. */
  readonly step: ILooseStep;

  /** What may meet from now on. */
  readonly watch: ILooseWatch | null;
}

/** Give back what a point had to lose of its thickness at the begin, as far as there is room now. */
function grow(
  whole: Float64Array,
  now: Float64Array,
  close: readonly ILooseClose[],
): Float64Array {
  const room: Float64Array = whole.slice();
  for (const { points, shares, gap } of close) {
    const need: number = points.reduce(
      (sum, point, k) => sum + Math.abs(shares[k]) * now[point],
      0,
    );
    for (const point of points)
      room[point] =
      Math.min(room[point], (now[point] * gap) / need);
  }
  return now.map((radius, point) => Math.max(radius, room[point]));
}
