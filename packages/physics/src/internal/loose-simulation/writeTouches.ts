import type { AutoMoviePhysicsClearanceReading } from "../../services/AutoMoviePhysicsClearanceReading";
import { STATE } from "../free-flight/STATE";
import { readPoint } from "../influence/readPoint";
import { turnInto } from "../influence/turnInto";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseGrip } from "./ILooseGrip";
import type { ILooseMark } from "./ILooseMark";
import type { ILoosePair } from "./ILoosePair";
import type { ILooseRule } from "./ILooseRule";
import type { ILooseState } from "./ILooseState";
import type { ILooseSystem } from "./ILooseSystem";
import type { ILooseTouch } from "./ILooseTouch";
import { RISES } from "./RISES";
import { addBlock } from "./addBlock";
import { addForce } from "./addForce";
import { addGripBlocks } from "./addGripBlocks";
import { addGrips } from "./addGrips";
import { areaOfContact } from "./areaOfContact";
import { blendAxis } from "./blendAxis";
import { countsSliding } from "./countsSliding";
import { easePress } from "./easePress";
import { isSoft } from "./isSoft";
import { listAnswering } from "./listAnswering";
import { prepareLayers } from "./prepareLayers";
import { pressMatter } from "./pressMatter";
import { pushSpring } from "./pushSpring";
import { readDampingRatio } from "./readDampingRatio";
import { readRunOut } from "./readRunOut";
import { readSpeed } from "./readSpeed";
import { squared } from "./squared";
import { staysSliding } from "./staysSliding";
import type { IPreparedRigidYield } from "./IPreparedRigidYield";
import { prepareRigidYield } from "./prepareRigidYield";
import { yieldFromPrepared } from "./yieldFromPrepared";

/** A cord does not rebound from what is firm, so nothing of its speed is left there. */
const FIRM: Pick<ILooseRule, "sides" | "ratio"> = {
  sides: null,
  ratio: readDampingRatio(0),
};

/**
 * Write what solids do to the points and pieces of cords, and these to rigid bodies.
 *
 * Each point is a ball. A piece pushes only by how much deeper it lies than both of its
 * points, so a piece that lies flat adds nothing and one over an edge is held there. The
 * push has no jump between the two cases. It falls where the deeper of these points goes in, which
 * the system has to know: the point is held as firmly as the piece, so without it the rounds would
 * swing about the answer. What overlapped at the begin of the request pushes
 * nothing, because it would throw both apart. What gives way takes something of the energy with
 * which a cord goes in, and what is firm takes all of it.
 *
 * Friction counts by how far the matter of the cord has gone over the solid. A point is always the
 * same matter. A piece is met where it lies nearest, and a cord that runs along itself over a round
 * solid leaves that place where it is while its matter goes through it. So of a piece the way of its
 * matter in each step is added up, and not the way of the place.
 *
 * What the touch did before tells which friction is its limit in the whole step. So the force jumps
 * from the one to the other between two steps alone.
 *
 * A side that does not answer moves the place of the touch as the other one does, and gets no force. What
 * answers then stops the blow with its own mass.
 *
 * @param states Thirteen numbers for each rigid body at the present places.
 * @param from The state at the begin of the step.
 * @param frames The link of each solid at the begin and at the end of the step.
 * @param readings Distance of each pair at the present places.
 * @param length Seconds of the step.
 * @param old Places that a point would have at the end if it came to rest at once.
 * @param reach Seconds that turn a way from `old` into a speed.
 * @param held Places where something that sticks came in touch in this step, by slot. They
 *   are kept over the rounds.
 * @param sunk What still overlaps without a push, by slot. It is written.
 * @param second The end of the step. Absent, how a rigid body stands inside is that of the end of all.
 */
export function writeTouches(
  { props: { gravity }, pieces, masses, loads, radii, lengths, carriers, cords, solids, rigids, distance: tolerance }: ILooseCase,
  system: ILooseSystem,
  pairs: readonly ILoosePair[],
  places: Float64Array,
  states: Float64Array,
  from: ILooseState,
  frames: readonly (readonly [Float64Array, Float64Array])[],
  readings: readonly AutoMoviePhysicsClearanceReading.IReading[],
  length: number,
  old: Float64Array,
  reach: number,
  held: Map<number, readonly [number, number, number]>,
  sunk: Map<number, number>,
  second: number = Infinity,
): readonly ILooseTouch[] {
  const weight: number = Math.sqrt(
    gravity.x * gravity.x + gravity.y * gravity.y + gravity.z * gravity.z,
  );
  const yieldCache: Map<number, IPreparedRigidYield> = new Map();
  const depths: Map<number, number> = new Map();
  /** Place of each point with a solid in the list of pairs. */
  const listed: Map<number, number> = new Map();
  const inside: Map<number, number> = new Map();
  for (const [index, { item, solid, points, cord }] of pairs.entries()) {
    if (points.length > 1) continue;
    const depth: number = -readings[index].distance;
    depths.set(item * carriers.length + solid, depth);
    listed.set(item * carriers.length + solid, index);
    const key: number = cord * carriers.length + solid;
    if (depth > 0) inside.set(key, (inside.get(key) ?? 0) + masses[item]);
  }

  const touches: ILooseTouch[] = [];
  const preparedByRule: Map<ILooseRule, ReturnType<typeof prepareLayers>> = new Map();
  for (const [index, pair] of pairs.entries()) {
    const { item, points, solid, cord, slot, rule } = pair;
    const had: ILooseMark | undefined = from.marks.get(slot);
    const mark: number = had?.mark ?? 0;
    if (mark === 2) continue;
    const { distance, normal, pointB } = readings[index];
    const [before, after] = frames[solid];
    // Deep inside the nearest surface changes, so what passes is held at its middle.
    const middle: boolean = rule.kind === "passes";
    const thick: number = points.length > 1 ? cords[cord].radius : radii[item];
    const radius: number = middle
      ? 0
      : Math.max(thick, solids[solid].clearance);
    const up: readonly [number, number, number] = [
      normal.x,
      normal.y,
      normal.z,
    ];
    const at: [number, number, number] = middle
      ? [
          places[3 * points[0]],
          places[3 * points[0] + 1],
          places[3 * points[0] + 2],
        ]
      : [pointB.x, pointB.y, pointB.z];
    let depth: number = -distance;
    let shares: readonly number[] = [1];
    /** The deeper end of a piece, where it lies in the solid too. */
    let deeper: number = -1;
    if (points.length > 1) {
      if (rule.kind !== "meets") continue;
      const [a, b]: [number, number] = [
        pieces[2 * (item - masses.length)],
        pieces[2 * (item - masses.length) + 1],
      ];
      const first: number = depths.get(a * carriers.length + solid) ?? 0;
      const other: number = depths.get(b * carriers.length + solid) ?? 0;
      if (Math.max(first, other) > 0) deeper = first >= other ? a : b;
      depth -= Math.max(0, first, other);
      const scale = Math.max(
        Math.abs(places[3 * b] - places[3 * a]),
        Math.abs(places[3 * b + 1] - places[3 * a + 1]),
        Math.abs(places[3 * b + 2] - places[3 * a + 2]),
      );
      let [along, whole]: [number, number] = [0, 0];
      for (let axis: number = 0; axis < 3; ++axis) {
        const way = (places[3 * b + axis] - places[3 * a + axis]) / (scale || 1);
        along += way * ((at[axis] - places[3 * a + axis]) + radius * up[axis]);
        whole += way * way;
      }
      const share = scale === 0 ? 0 : Math.min(1, Math.max(0, along / scale / whole));
      shares = [1 - share, share];
    }
    const free: number = Math.max(0, Math.min(had?.sunk ?? 0, depth));
    if (had && had.sunk > 0) sunk.set(slot, free);
    depth -= free;
    const sticks: boolean = mark === 3 || (rule.kind === "sticks" && depth > 0);
    if (depth <= 0 && !sticks) continue;

    // With which speed both meet, where the step begins. Of what sticks every direction counts.
    const u: readonly [number, number, number] = [
      blendAxis(from.speeds, points, shares, 0),
      blendAxis(from.speeds, points, shares, 1),
      blendAxis(from.speeds, points, shares, 2),
    ];
    const v: readonly number[] = readSpeed(before, at);
    const slip: readonly [number, number, number] = [
      u[0] - v[0],
      u[1] - v[1],
      u[2] - v[2],
    ];
    const meets: number = weight * length + (sticks
      ? Math.sqrt(slip[0] * slip[0] + slip[1] * slip[1] + slip[2] * slip[2])
      : up[0] * (v[0] - u[0]) + up[1] * (v[1] - u[1]) + up[2] * (v[2] - u[2]));
    const strikes: boolean = mark === 0 &&
      !middle &&
      !isSoft(rule) &&
      meets > 0 &&
      meets * meets > 2 * weight * RISES * tolerance;

    const give: number = rule.give ?? from.give;
    const force: [number, number, number] = [0, 0, 0];
    const stiffness: number[] = [0, 0, 0, 0, 0, 0, 0, 0, 0];
    let anchor: readonly [number, number, number];
    /** Whether it slides at the begin and at the end of the step. */
    let [slides, stays]: [boolean, boolean] = [false, false];
    /** Metres below the surface of the cord at which both push each other. */
    let below: number = 0;
    /** Newtons for each metre by which the deeper end goes in, against the push of the piece. */
    let eased: readonly number[] = [0, 0, 0];
    if (sticks) {
      // The place of the touch turns with the solid, and the point with nothing.
      const stuck: readonly [number, number, number] | undefined = had && mark === 3
        ? had.anchor
        : held.get(slot);
      const spot: [number, number, number] = [
        places[3 * item],
        places[3 * item + 1],
        places[3 * item + 2],
      ];
      // It is caught on the surface, however far the step had gone on behind it.
      const [ox, oy, oz]: readonly number[] = spot.map(
        (value, axis) => value + Math.max(0, depth) * up[axis] - after[axis],
      );
      const kept: readonly [number, number, number] = stuck ??
        turnInto(after, 0, ox, oy, oz);
      held.set(slot, kept);
      const [x, y, z] = readPoint(after, 0, {
        x: kept[0],
        y: kept[1],
        z: kept[2],
      });
      const spring = pushSpring(
        [spot[0] - x, spot[1] - y, spot[2] - z],
        give,
        Infinity,
      );
      for (let axis: number = 0; axis < 3; ++axis)
        force[axis] = spring.force[axis];
      for (let k: number = 0; k < 9; ++k) stiffness[k] = spring.stiffness[k];
      depth =
        Math.sqrt(squared(spot[0] - x) + squared(spot[1] - y) + squared(spot[2] - z));
      anchor = kept;
    } else {
      // A cord lies on the solid as a cylinder does, a point for half of both pieces beside it.
      const long: number = points.length > 1
        ? lengths[item - masses.length]
        : (masses[item] - (loads.length ? loads[item] : 0)) / cords[cord].cord.density;
      const lies = rule.layers.length > 0 && !middle
        ? areaOfContact({ edge: 2 * long, round: 0, radius: thick }, depth)
        : { area: 0, growth: 0 };
      let preparedLayers: ReturnType<typeof prepareLayers> | undefined;
      if (!middle && rule.layers.length > 0) {
        preparedLayers = rule.preparedLayers ?? preparedByRule.get(rule);
        if (preparedLayers === undefined) {
          preparedLayers = prepareLayers(rule.layers);
          preparedByRule.set(rule, preparedLayers);
        }
      }
      const pressed = middle
        ? { force: 0, give, first: 0 }
        : pressMatter(
            rule,
            from.give,
            { area: lies.area, part: 1 },
            depth,
            preparedLayers,
          );
      const speed: readonly number[] = readSpeed(after, at);
      const goes: [number, number, number] = [0, 0, 0];
      for (let axis: number = 0; axis < 3; ++axis) {
        let own: number = 0;
        for (const [k, point] of points.entries())
          own +=
            (shares[k] *
            (places[3 * point +
            axis] -
            old[3 * point +
            axis])) / reach;
        goes[axis] = own - speed[axis];
      }
      const rate: number = -up[0] * goes[0] - up[1] * goes[1] - up[2] * goes[2];
      slides =
        !middle && countsSliding(rule, mark === 0 ? null : mark === 5, slip, up, 2 * weight * RISES * tolerance);
      const friction: number = slides ? rule.sliding : rule.friction;
      const { rigid: own } = solids[solid]!;
      let mass: number;
      if (rule.still === 0) {
        let prepared: IPreparedRigidYield | undefined = yieldCache.get(own);
        if (prepared === undefined) {
          prepared = prepareRigidYield(
            rigids[own]!,
            states.subarray(STATE * own, STATE * (own + 1)),
            second,
          );
          yieldCache.set(own, prepared);
        }
        mass = 1 / yieldFromPrepared(prepared, at, up);
      } else {
        mass = points.reduce((sum, point, k) => sum + shares[k]! * masses[point]!, 0);
      }
      const late: number = middle
        ? 0
        : readRunOut(
            isSoft(rule) ? rule : FIRM,
            pressed.first,
            depth,
            mass,
            pressed.force / depth,
          );
      const { press: push, climb, deepen } = easePress(
        pressed.force,
        1 / pressed.give + (lies.area > 0 ? (lies.growth * pressed.force) / lies.area : 0),
        depth,
        rate,
        late,
        reach,
      );
      below = pressed.first;
      if (rule.layers.length > 0) depth = from.give * push;
      const most: number = middle
        ? (rule.resists * masses[item]) / inside.get(cord * carriers.length + solid)!
        : friction * push;
      // Where this place of the cord was at the begin of the step.
      const begun: [number, number, number] = turnInto(
        before,
        0,
        blendAxis(from.places, points, shares, 0, -radius * up[0]) - before[0],
        blendAxis(from.places, points, shares, 1, -radius * up[1]) - before[1],
        blendAxis(from.places, points, shares, 2, -radius * up[2]) - before[2],
      );
      const drawn: readonly [number, number, number] | null = had && (mark === 1 || mark === 5)
        ? had.anchor
        : null;
      const kept: readonly [number, number, number] = drawn === null
        ? begun
        : points.length > 1
          ? [begun[0] - drawn[0], begun[1] - drawn[1], begun[2] - drawn[2]]
          : drawn;
      const [x, y, z] = readPoint(after, 0, {
        x: kept[0],
        y: kept[1],
        z: kept[2],
      });
      const way: [number, number, number] = [at[0] - x, at[1] - y, at[2] - z];
      const rise: number = middle
        ? 0
        : way[0] * up[0] + way[1] * up[1] + way[2] * up[2];
      const spring = pushSpring(
        [way[0] - rise * up[0], way[1] - rise * up[1], way[2] - rise * up[2]],
        give,
        most,
      );
      for (let row: number = 0; row < 3; ++row) {
        force[row] = push * up[row] + spring.force[row];
        for (let column: number = 0; column < 3; ++column) {
          // Without the part along the normal, which the push itself carries.
          const own: number = spring.stiffness[3 *
            row] * up[0] +
            spring.stiffness[3 * row +
            1] * up[1] +
            spring.stiffness[3 * row +
            2] * up[2];
          stiffness[3 * row + column] = spring.stiffness[3 * row + column];
          if (middle) continue;
          stiffness[3 * row +
            column] +=
            up[row] * up[column] * climb - own * up[column];
          if (spring.slips)
            stiffness[3 * row +
            column] -= friction * spring.along[row] * up[column] * climb;
        }
      }
      if (deeper >= 0)
        eased =
          up.map((value, axis) => deepen * (value - (spring.slips ? friction * spring.along[axis] : 0)));
      stays =
        !middle && staysSliding(rule, slides, spring.slips, slip, goes, up, 2 * weight * RISES * tolerance);
      const [p, q, r]: readonly number[] = spring.force;
      anchor = points.length > 1
        ? turnInto(after, 0, -give * p, -give * q, -give * r)
        : spring.slips
          ? turnInto(
              after,
              0,
              at[0] + give * p - after[0],
              at[1] + give * q - after[1],
              at[2] + give * r - after[2],
            )
          : kept;
    }

    const { rigid } = solids[solid];
    /** How a place moves with some points and with the body behind the solid. */
    function gripsAt(
      own: readonly number[],
      parts: readonly number[],
      place: readonly number[],
    ): readonly ILooseGrip[] {
      const loose: readonly ILooseGrip[] = own.map((point, k) => ({
        node: system.points[point],
        point,
        share: parts[k],
        arm: null,
      }));
      return rigid < 0
        ? loose
        : [
            ...loose,
            {
              node: system.rigids[rigid],
              point: -1,
              share: -1,
              arm: [
                place[0] - states[STATE * rigid],
                place[1] - states[STATE * rigid + 1],
                place[2] - states[STATE * rigid + 2],
              ],
            },
          ];
    }
    // A single point on a solid that is led needs no list of what moves it.
    const grips: readonly ILooseGrip[] = rigid >= 0 || deeper >= 0
      ? gripsAt(points, shares, [
          at[0] + below * up[0],
          at[1] + below * up[1],
          at[2] + below * up[2],
        ])
      : [];
    const pushed: readonly ILooseGrip[] = listAnswering(grips, rule.still);
    if (rigid >= 0)
      // The body behind the solid takes the opposite force and moves the place of the touch.
      addGrips(system, grips, force, stiffness, pushed);
    else
      for (const [k, point] of points.entries()) {
        addForce(system.forces, point, force, shares[k]);
        for (const [other, column] of points.entries())
          addBlock(system, system.points[point], system.points[column], stiffness, shares[k] * shares[other]);
      }
    if (deeper >= 0) {
      const { normal: out, pointB: spot } = readings[listed.get(
        deeper * carriers.length + solid,
      )!];
      addGripBlocks(
        system,
        pushed,
        gripsAt([deeper], [1], [spot.x, spot.y, spot.z]),
        eased.flatMap((value) => [
          -value * out.x,
          -value * out.y,
          -value * out.z,
        ]),
      );
    }
    touches.push({
      pair,
      shares,
      depth,
      anchor,
      strikes,
      slides: stays,
      turns: stays !== slides,
      normal: [-up[0], -up[1], -up[2]],
      approach: slip,
      load: {
        statement: rule.statement,
        mover: rule.still === 1 ? -1 : carriers[solid],
        rigid: rule.still === 1 ? -1 : rigid,
        force: [-force[0], -force[1], -force[2]],
        point: at,
      },
    });
  }
  return touches;
}
