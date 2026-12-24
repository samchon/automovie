import { STATE } from "../free-flight/STATE";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseClose } from "./ILooseClose";
import type { ILooseLapTouch } from "./ILooseLapTouch";
import type { ILooseLoad } from "./ILooseLoad";
import type { ILooseMeshShape } from "./ILooseMeshShape";
import type { ILooseMeshSpan } from "./ILooseMeshSpan";
import type { ILoosePair } from "./ILoosePair";
import type { ILooseRun } from "./ILooseRun";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseState } from "./ILooseState";
import type { ILooseStep } from "./ILooseStep";
import type { ILooseStrain } from "./ILooseStrain";
import type { ILooseSum } from "./ILooseSum";
import type { ILooseSweep } from "./ILooseSweep";
import type { ILooseTouch } from "./ILooseTouch";
import type { ILooseWatch } from "./ILooseWatch";
import { bendSheet } from "./bendSheet";
import { bounceMeshes } from "./bounceMeshes";
import { dampPoints } from "./dampPoints";
import { driveMeshes } from "./driveMeshes";
import { holdMeshes } from "./holdMeshes";
import { inertsOf } from "./inertsOf";
import { limitMoves } from "./limitMoves";
import { listClose } from "./listClose";
import { listNearPairs } from "./listNearPairs";
import { meetMeshes } from "./meetMeshes";
import { missMeshes } from "./missMeshes";
import { moveRigid } from "./moveRigid";
import { pressFacets } from "./pressFacets";
import { pressSolids } from "./pressSolids";
import { pressVolume } from "./pressVolume";
import { pullSheet } from "./pullSheet";
import { readEnd } from "./readEnd";
import { readMomenta } from "./readMomenta";
import { readMover } from "./readMover";
import { readPairs } from "./readPairs";
import { readRigidFrame } from "./readRigidFrame";
import { readSpeed } from "./readSpeed";
import { resistPasses } from "./resistPasses";
import { searchMeshes } from "./searchMeshes";
import { solveSmall } from "./solveSmall";
import { stickMeshes } from "./stickMeshes";
import { yieldMeshes } from "./yieldMeshes";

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
): ISwept {
  const { meshes, strung, masses, matters, solids, carriers, movers, rigids, holds, ties, cords, distance } = one;
  const own: ILooseMeshSpan = span.meshes!;
  const { second: end, length, state } = step;
  budget.left -=
    400 * meshes!.facets.length + 400 * own.pairs.length + 100 * (masses.length -
    strung);

  const places: Float64Array = before.places.slice();
  places.set(state.places.subarray(0, 3 * strung));
  const lightness: Float64Array = masses.map((mass) => (mass > 0
    ? 1 / mass
    : 0));
  const speeds: Float64Array = state.speeds.slice();
  for (const { point } of ties) {
    lightness[point] = 0;
    places.set(state.places.subarray(3 * point, 3 * point + 3), 3 * point);
  }
  for (const { hold, point, first } of own.pins) {
    const { frame, place } = readEnd(
      one,
      first ? holds[hold].b : holds[hold].a,
      places,
      state.rigids,
      end,
    );
    lightness[point] = 0;
    places.set(place, 3 * point);
    speeds.set(frame ? readSpeed(frame, place) : [0, 0, 0], 3 * point);
  }

  // What drives them, with the drag by the speeds at the end.
  const shape: ILooseMeshShape = own.shape(end);
  const { pushes, drags } = driveMeshes(one, shape, before, begin, end);
  for (let point: number = strung; point < masses.length; ++point) {
    if (lightness[point] === 0) continue;
    const matrix: Float64Array = drags.subarray(9 * point, 9 * point + 9).map(
      (value, k) => length * value + (k % 4 === 0 ? masses[point] : 0),
    );
    const goes: Float64Array = Float64Array.from(
      [0, 1, 2],
      (axis) => masses[point] * before.speeds[3 * point + axis] + length * pushes[3 * point + axis],
    );
    solveSmall(matrix, goes);
    for (let axis: number = 0; axis < 3; ++axis)
      places[3 * point +
      axis] = before.places[3 * point +
      axis] + length * goes[axis];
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
  function settle(): void {
    for (const number of rigids.keys()) {
      const move: Float64Array = sweep.moved.subarray(
        6 * number,
        6 * number + 6,
      );
      if (move.every((value) => value === 0)) continue;
      moveRigid(states, number, move);
      for (let k: number = 0; k < 6; ++k) turned[6 * number + k] += move[k];
      move.fill(0);
    }
  }

  const back: boolean = Math.round(begin / length) % 2 !== 0;
  const lags: readonly number[] = matters.map(
    ({ declared: { retardation } }) => (retardation ?? 0) / length,
  );
  function along(numbers: readonly number[]): readonly number[] {
    return back ? [...numbers].reverse() : numbers;
  }
  const wear: Float64Array = before.swept!.wear;
  const strains: readonly ILooseStrain[] = meshes!.sheets.map(
    (sheet, number) => {
      const now = shape.sheets[number];
      const [cells, threads]: readonly (readonly number[])[] = [
        along(own.orders[sheet.matter].cells),
        along(own.orders[sheet.matter].threads),
      ];
      bendSheet(sweep, sheet, now, cells, lags[sheet.matter]);
      return pullSheet(
        sweep,
        sheet,
        now,
        wear.subarray(sheet.wear, sheet.wear + 3 * now.areas.length),
        cells,
        threads,
        lags[sheet.matter],
      );
    },
  );
  const sizes: readonly Float64Array[] = meshes!.volumes.map(
    ({ matter, wear: from }, number) => {
      const now = shape.volumes[number];
      return pressVolume(
        sweep,
        now,
        wear.subarray(from, from + 9 * now.sizes.length),
        along(own.orders[matter].cells),
        lags[matter],
      );
    },
  );
  const holding = holdMeshes(one, sweep, own.holds, before, end);
  settle();

  const frames: readonly (readonly [Float64Array, Float64Array])[] = solids.map(
    ({ rigid, shift }, solid) => (rigid < 0
      ? [
          readMover(movers[carriers[solid]], null, begin, "right"),
          readMover(movers[carriers[solid]], null, end, "left"),
        ]
      : [
          readRigidFrame(one, before.rigids, rigid, begin, shift),
          readRigidFrame(one, states, rigid, end, shift, "left"),
        ]),
  );
  const kept: ILooseRun["kept"] = {
    marks: state.marks.slice(),
    anchors: state.anchors.slice(),
    sunk: state.sunk.slice(),
  };
  // What cords have there stays, and what sheets and volumes have is found anew.
  kept.marks.fill(0, strung * solids.length, masses.length * solids.length);
  kept.sunk.fill(0, strung * solids.length, masses.length * solids.length);
  const run: ILooseRun = {
    one,
    meshes: own,
    sweep,
    from: before,
    kept,
    end,
    frames,
    radii: before.swept!.radii,
    left: new Map(),
    glues: [...before.swept!.glues],
    touches: new Map(),
    laps: new Map(),
    bounces: [],
    loosened: [],
    unlapped: [],
  };
  const listed = listNearPairs(
    one,
    { pairs: own.pairs, meets: [] },
    before,
    frames.map(([first]) => first),
    begin,
    length,
  );
  const pairs: readonly ILoosePair[] = listed.pairs.map(({ pair }) => pair);
  const readings = readPairs(one, pairs, places, states, end);
  stickMeshes(run, pairs, readings);
  pressSolids(run, pairs, readings);
  settle();
  pressFacets(run);

  /** The farthest way of a point between two lists of places. */
  function measureMost(from: Float64Array, to: Float64Array): number {
    let most: number = 0;
    for (const point of meshes!.points)
      most =
      Math.max(most, Math.sqrt((to[3 * point] - from[3 * point]) ** 2 + (to[3 * point + 1] - from[3 * point + 1]) ** 2 + (to[3 * point + 2] - from[3 * point + 2]) ** 2));
    return most;
  }
  const way: number = measureMost(before.places, places);
  // Both sides may go, and the conditions of the contact move them once more.
  const watch: ILooseWatch = known && measureMost(known.places, before.places) + 2 * way <= known.slack
    ? known
    : searchMeshes(one, own, before.places, 2 * SERVES * way + distance);
  const close: readonly ILooseClose[] = listClose(run, watch, way);
  meetMeshes(run, close);
  resistPasses(run);
  const passed: number = limitMoves(sweep, close, distance);
  settle();
  // A point that went beyond what is near may have gone through a solid unseen.
  const farthest: number = listed.near > 0 && own.pairs.length > 0
    ? measureMost(predicted, places) / listed.near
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
  const led: readonly boolean[] = Array.from(lightness, (value) => value === 0);
  for (const { points, damping } of meshes!.groups)
    dampPoints(damping, points, masses, led, places, speeds, length);

  const missing: number = missMeshes(meshes!, shape, own.orders, sweep, wear, {
    strains,
    sizes,
    lags,
  });
  const depth: number = [...run.touches.values()].reduce(
    (most, sum) => Math.max(most, sum.depth),
    0,
  );
  /** What something that leads receives from a point that goes with it: all that the point itself does not take. */
  function borne(point: number): readonly [number, number, number] {
    const [x, y, z]: readonly number[] = [0, 1, 2].map((axis) => {
      const drag: number = [0, 1, 2].reduce(
        (sum, k) => sum + drags[9 * point + 3 * axis + k] * speeds[3 * point + k],
        0,
      );
      return sweep.forces[3 * point + axis] + pushes[3 * point + axis] - drag - (masses[point] * (speeds[3 * point + axis] - before.speeds[3 * point + axis])) / length;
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
    if (
      breaks !== null &&
      before.calm >= 0 &&
      Math.sqrt(force[0] ** 2 + force[1] ** 2 + force[2] ** 2) > breaks
    )
      parted.push(hold);
  }
  const gone: Uint8Array = state.parted.slice();
  for (const hold of parted) gone[hold] = 1;

  /** The sum over all places as one push at their middle. */
  function meanOf(
    { force, moment, place, normal, approach, size }: ILooseSum,
  ): { readonly place: readonly [number, number, number]; readonly moment: readonly [number, number, number]; readonly normal: readonly [number, number, number]; readonly approach: readonly [number, number, number] } {
    const [middle, out, goes]: readonly (readonly number[])[] = [place, normal, approach].map(
      (values) => values.map((value) => (size > 0 ? value / size : 0)),
    );
    const wide: number = Math.sqrt(out[0] ** 2 + out[1] ** 2 + out[2] ** 2) ||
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
    ([key, sum]): ILooseTouch => {
      const [cord, solid]: [number, number] = [
        Math.floor(key / solids.length),
        key % solids.length,
      ];
      const { rule } = own.walls.has(key)
        ? { rule: own.walls.get(key)! }
        : own.pairs.find((pair) => pair.cord === cord && pair.solid === solid)!;
      const { place, moment, normal, approach } = meanOf(sum);
      return {
        pair: { item: -1, points: [], solid, cord, slot: -1, rule },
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
    ([key, sum]): ILooseLapTouch => {
      const { place, normal, approach } = meanOf(sum);
      return {
        pair: {
          a: -1,
          b: -1,
          cross: (own.crosses.get(key) ?? own.passes.get(key))!,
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
  const yielded: Float64Array = yieldMeshes(meshes!, shape, places, wear);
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
      way: Math.max(step.way, passed, farthest, missing / distance),
      error: step.error ?? (cords.length + rigids.length === 0 ? 0 : null),
      loads: [...step.loads, ...loads, ...touches.map(({ load }) => load)],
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
    return Math.sqrt((places[3 * a] - places[3 * b]) ** 2 + (places[3 * a + 1] - places[3 * b + 1]) ** 2 + (places[3 * a + 2] - places[3 * b + 2]) ** 2) >
      one.radii[a] + one.radii[b];
  }
}

/** Steps like the present one for which a search of what is near shall serve. */
const SERVES: number = 16;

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
