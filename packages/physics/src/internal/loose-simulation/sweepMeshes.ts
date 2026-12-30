import { upperHypot3 } from "../clearance/upperHypot3";
import { upperSum } from "../clearance/upperSum";
import { STATE } from "../free-flight/STATE";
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
import type { IMissScratch } from "./IMissScratch";
import type { IPreparedSheetMatter } from "./IPreparedSheetMatter";
import type { ISheetScratch } from "./ISheetScratch";
import type { IThreadScratch } from "./IThreadScratch";
import { SERVES } from "./SERVES";
import { bendSheet } from "./bendSheet";
import { bounceMeshes } from "./bounceMeshes";
import { boundLooseLinks } from "./boundLooseLinks";
import { buildBoxTree } from "./buildBoxTree";
import { createCloseCollector } from "./createCloseCollector";
import { createStrained } from "./createStrained";
import { dampPoints } from "./dampPoints";
import { driveMeshes } from "./driveMeshes";
import { holdMeshes } from "./holdMeshes";
import { inertsOf } from "./inertsOf";
import { isBorne } from "./isBorne";
import { limitMoves } from "./limitMoves";
import { listClose } from "./listClose";
import { listNearPairs } from "./listNearPairs";
import { measurePair } from "./measurePair";
import { meetMeshes } from "./meetMeshes";
import { meshSweepCost } from "./meshSweepCost";
import { missMeshes } from "./missMeshes";
import { moveRigid } from "./moveRigid";
import { placeLooseLinks } from "./placeLooseLinks";
import { prepareCellSlopes } from "./prepareCellSlopes";
import { prepareSheetMatter } from "./prepareSheetMatter";
import { pressFacets } from "./pressFacets";
import { pressSolids } from "./pressSolids";
import { pressVolume } from "./pressVolume";
import { pullSheet } from "./pullSheet";
import { readEnd } from "./readEnd";
import { readMomenta } from "./readMomenta";
import { readMover } from "./readMover";
import { readRigidFrame } from "./readRigidFrame";
import { readSpeed } from "./readSpeed";
import { readWalls } from "./readWalls";
import { refitBoxTree } from "./refitBoxTree";
import { resistPasses } from "./resistPasses";
import { searchMeshes } from "./searchMeshes";
import { solveSmall } from "./solveSmall";
import { stickMeshes } from "./stickMeshes";
import { updateSheetThreadWear } from "./updateSheetThreadWear";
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
  const { meshes, strung, masses, solids, carriers, movers, rigids, holds, ties, distance } = one;
  const own: ILooseMeshSpan = span.meshes!;
  const { second: end, length, state } = step;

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
  );
  const dt2: number = length * length;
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
  const predicted: Float64Array = places.slice();
  const states: Float64Array = state.rigids.slice();
  const sweep: ILooseSweep = {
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
      prepared = prepareSheetMatter(sheet, now);
      sheetMatterCache[number] = { shape: now, prepared };
    }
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
  const holdTotals: Float64Array | undefined = mayRepeat && !before.jumped &&
    own.holds.some((hold) => holds[hold]!.breaks !== null)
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
    if (cachedSpacing < 0)
      cachedSpacing = meanEdge(meshes!.edges, before.places);
    return cachedSpacing;
  }
  /** Shorten each way to the most that a step may go. */
  function leash(): void {
    const stepLimit: number = LEAP * spacingOf();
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
  let sharedSolidTree: IBoxTree | null = null;
  if (sharedSolidBoxes !== undefined) {
    if (own.solidTreeCache.tree === null) {
      sharedSolidTree = buildBoxTree(sharedSolidBoxes);
      own.solidTreeCache.tree = sharedSolidTree;
    } else {
      sharedSolidTree = own.solidTreeCache.tree;
      refitBoxTree(sharedSolidTree, sharedSolidBoxes);
    }
  }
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
  const near: number = settles
    ? upperSum(upperSum(swift, measureMost(predicted, places, 0, 0, 0)), 2 * own.maxRadius)
    : swift;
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
    if (own.solidTreeCache.tree === null) {
      own.solidTreeCache.tree = buildBoxTree(run.solidBoxes);
    } else {
      refitBoxTree(own.solidTreeCache.tree, run.solidBoxes);
    }
    run.solidTree = own.solidTreeCache.tree;
  }
  pressFacets(run);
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
  /** What all go together brings no two of them nearer. */
  function measureApart(from: Float64Array, to: Float64Array): number {
    const { points } = meshes!;
    const count: number = points.length;
    let mx: number = 0;
    let my: number = 0;
    let mz: number = 0;
    for (let i: number = 0; i < count; ++i) {
      const at: number = 3 * points[i]!;
      mx += to[at]! - from[at]!;
      my += to[at + 1]! - from[at + 1]!;
      mz += to[at + 2]! - from[at + 2]!;
    }
    const inv: number = 1 / count;
    if (!Number.isFinite(mx) || !Number.isFinite(my) || !Number.isFinite(mz))
      return measureMost(from, to, 0, 0, 0);
    return measureMost(from, to, mx * inv, my * inv, mz * inv);
  }
  const way: number = measureApart(before.places, places);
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
  const drift: number = slackFits
    ? measureApart(known!.places, before.places)
    : Infinity;
  const reuseWatch: boolean = known !== null && upperSum(drift, way) <= known.slack;
  let watch: ILooseWatch;
  let close: readonly ILooseClose[];
  if (reuseWatch) {
    watch = known!;
    budget.left -= meshSweepCost(
      meshes!.facets.length,
      own.pairCount,
      masses.length - strung,
      (watch.corners.length + watch.edges.length) / 2,
    );
    close = listClose(run, watch, way, drift);
  } else {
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
  shoved ||= bounced;
  const led: readonly boolean[] = own.led;
  for (const { points, damping } of meshes!.groups)
    dampPoints(damping, points, masses, led, places, speeds, length);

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
      touches: [...step.touches, ...touches],
      laps: [...step.laps, ...laps],
      parted,
      depth: Math.max(step.depth, depth),
      loosened: [...step.loosened, ...run.loosened],
      unlapped: [
        ...step.unlapped,
        ...run.unlapped.map(({ key, place }) => ({ cross: own.crosses.get(key)!, place })),
      ],
      way: Math.max(step.way, closes, farthest),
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
