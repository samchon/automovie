import { STATE } from "../free-flight/STATE";
import { readPoint } from "../influence/readPoint";
import { turnInto } from "../influence/turnInto";
import { turnVector } from "../influence/turnVector";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseContact } from "./ILooseContact";
import type { ILooseGrip } from "./ILooseGrip";
import type { ILooseHit } from "./ILooseHit";
import type { ILooseMeet } from "./ILooseMeet";
import type { ILooseNear } from "./ILooseNear";
import type { ILooseRoll } from "./ILooseRoll";
import type { ILooseSpot } from "./ILooseSpot";
import type { ILooseState } from "./ILooseState";
import type { ILooseSystem } from "./ILooseSystem";
import { RISES } from "./RISES";
import { addGrips } from "./addGrips";
import { countsSliding } from "./countsSliding";
import { dotAcross } from "./dotAcross";
import { easePress } from "./easePress";
import { isEased } from "./isEased";
import { isPoint } from "./isPoint";
import { isSoft } from "./isSoft";
import { listAnswering } from "./listAnswering";
import type { IPreparedRigidYield } from "./IPreparedRigidYield";
import { measureInert } from "./measureInert";
import { prepareLayers } from "./prepareLayers";
import { pressMatter } from "./pressMatter";
import { pushSpring } from "./pushSpring";
import { readRunOut } from "./readRunOut";
import { readSlip } from "./readSlip";
import { readSpeed } from "./readSpeed";
import { squared } from "./squared";
import { staysSliding } from "./staysSliding";
import { writeRoll } from "./writeRoll";

/**
 * Write what solids of rigid bodies and other solids do to each other.
 *
 * At each point both push by the depth over what they give. What overlapped at the begin of
 * the request or in the state of an impact pushes nothing, because it would throw both
 * apart. How far one has slid against the
 * other is added up from the movements of both at that point. So a ball that rolls has slid
 * by nothing, and a box that rests is held where it is. Whether a point slid until now tells which
 * friction is its limit in the whole step.
 *
 * Both push each other where the pressure of both sides is the same, by as much below the
 * surface of the first as it gives way. The points of a measured layer share the force by their
 * areas, and the spring of the friction too.
 *
 * What sticks is held at each point as a hold is, and gives way as little. Where it comes in
 * touch with a speed it is caught there at one second, which takes all of that speed.
 *
 * Firm things strike each other at one second. Matter that gives way takes up a blow over its
 * depth instead, and what it loses there acts against the speed of the compression.
 *
 * A side that does not answer moves the place of the touch as the other one does, and gets no force.
 *
 * @param read The pairs with their points at the present places.
 * @param states Thirteen numbers for each rigid body at the present places.
 * @param from The state at the begin of the step.
 * @param frames The link of each solid at the begin and at the end of the step.
 * @param second The end of the step.
 * @param reach Seconds that turn a way of this step into a speed.
 * @param opens Whether points that did not touch at the begin push nothing yet, which finds
 *   the state in which two bodies meet.
 * @param held Where something that sticks came in touch in this step, by pair. It is kept
 *   over the rounds.
 * @param trials Points already tried on the static branch in this step. Omit on the final round.
 * @returns What pushes, the points that overlap without a push, and what holds back a turn.
 * @reference Cundall and Strack, A discrete numerical model for granular assemblies,
 *   Géotechnique 29, 1979: the shear force from the slip that is added up.
 */
export function writeMeets(
  one: ILooseCase,
  system: ILooseSystem,
  read: readonly ILooseNear[],
  states: Float64Array,
  from: ILooseState,
  frames: readonly (readonly [Float64Array, Float64Array])[],
  length: number,
  second: number,
  reach: number,
  opens: boolean,
  held: Map<string, readonly ILooseSpot[]>,
  trials?: Map<ILooseMeet, Set<number>>,
): { readonly hits: readonly ILooseHit[]; readonly lying: readonly ILooseSpot[]; readonly rolls: readonly ILooseRoll[]; readonly predicted: boolean } {
  const { props: { gravity }, solids, rigids, distance } = one;
  const weight: number = Math.sqrt(
    gravity.x * gravity.x + gravity.y * gravity.y + gravity.z * gravity.z,
  );
  const hits: ILooseHit[] = [];
  let predicted: boolean = false;
  const lying: ILooseSpot[] = [];
  const rolls: ILooseRoll[] = [];
  const yieldCache: Map<number, IPreparedRigidYield> = new Map();
  /** How a place moves with both sides, the first against the second. */
  function gripsAt(
    { a, b }: ILooseMeet,
    place: readonly number[],
  ): readonly ILooseGrip[] {
    const grips: ILooseGrip[] = [];
    for (let share: number = 1; share >= -1; share -= 2) {
      const { rigid } = solids[share > 0 ? a : b];
      if (rigid < 0) continue;
      const at: number = STATE * rigid;
      grips.push({
        node: system.rigids[rigid],
        point: -1,
        share,
        arm: [
          place[0] - states[at],
          place[1] - states[at + 1],
          place[2] - states[at + 2],
        ],
      });
    }
    return grips;
  }
  /** Way of the first against the second at a place since the begin of the step. */
  function wayAt(
    { a, b }: ILooseMeet,
    place: readonly number[],
  ): readonly [number, number, number] {
    const near: readonly [number, number, number] = beginOf(a, place);
    const far: readonly [number, number, number] = beginOf(b, place);
    return [far[0] - near[0], far[1] - near[1], far[2] - near[2]];
  }
  /** Where a place of a solid was at the begin of the step. */
  function beginOf(
    solid: number,
    place: readonly number[],
  ): readonly [number, number, number] {
    const [before, after] = frames[solid];
    const [x, y, z] = turnInto(
      after,
      0,
      place[0] - after[0],
      place[1] - after[1],
      place[2] - after[2],
    );
    return readPoint(before, 0, { x, y, z });
  }
  /** What each pair keeps of the step before. */
  const spotsOf: Map<number, ILooseSpot[]> = new Map();
  for (const spot of from.spots) {
    const pair: number = spot.a * solids.length + spot.b;
    const known: ILooseSpot[] | undefined = spotsOf.get(pair);
    if (known === undefined) spotsOf.set(pair, [spot]);
    else known.push(spot);
  }

  for (const { meet, gap, contacts } of read) {
    const { a, b, rule } = meet;
    if (from.loosed.has(a * solids.length + b)) continue;
    const give: number = rule.give ?? from.give;
    const own: readonly ILooseSpot[] = spotsOf.get(a * solids.length + b) ?? [];
    const kept: readonly ILooseSpot[] = own.filter(isPoint);
    const after: Float64Array = frames[b][1];

    if (rule.kind === "passes") {
      if (gap >= 0 || rule.resists === 0) continue;
      const at: number = STATE * solids[a].rigid;
      const centre: readonly [number, number, number] = [
        states[at],
        states[at + 1],
        states[at + 2],
      ];
      const slid: readonly number[] = turnBy(after, kept[0]?.slip ?? [0, 0, 0]);
      const way: readonly number[] = wayAt(meet, centre);
      const spring = pushSpring(
        [slid[0] + way[0], slid[1] + way[1], slid[2] + way[2]],
        give,
        rule.resists,
      );
      addGrips(system, gripsAt(meet, centre), spring.force, spring.stiffness);
      const [x, y, z]: readonly number[] = spring.force.map(
        (value) => -give * value,
      );
      const [u, v]: readonly (readonly number[])[] = [a, b].map((solid) =>
        readSpeed(frames[solid][0], centre),
      );
      hits.push({
        approach: [u[0] - v[0], u[1] - v[1], u[2] - v[2]],
        meet,
        depth: -gap,
        sinks: -gap,
        first: 0,
        force: spring.force,
        place: centre,
        normal: [0, 0, 0],
        strikes: false,
        turns: false,
        spot: {
          a,
          b,
          id: INSIDE,
          kind: "passes",
          slip: turnInto(after, 0, x, y, z),
          foot: [0, 0, 0],
          sunk: 0,
          slides: false,
        },
      });
      continue;
    }

    if (rule.kind === "sticks") {
      const key: string = `${a}/${b}`;
      const link: Float64Array = frames[a][1];
      const spots: readonly ILooseSpot[] = kept.length > 0 ? kept : (held.get(key) ?? contacts.filter((
        { depth },
      ) => depth > 0).map((
        { id, place: [x, y, z] },
      ): ILooseSpot => ({
        a, b, id, kind: "sticks",
        slip: turnInto(after, 0, x - after[0], y - after[1], z - after[2]), foot: turnInto(link, 0, x - link[0], y - link[1], z - link[2]), sunk: 0, slides: false,
      })));
      if (spots.length === 0) continue;
      held.set(key, spots);
      for (const spot of spots) {
        const [place, other]: readonly (readonly [number, number, number])[] = [
          pointOf(link, spot.foot),
          pointOf(after, spot.slip),
        ];
        const way: readonly [number, number, number] = [
          place[0] - other[0],
          place[1] - other[1],
          place[2] - other[2],
        ];
        const [u, v]: readonly (readonly number[])[] = [a, b].map((solid) =>
          readSpeed(frames[solid][0], place),
        );
        const approach: readonly [number, number, number] = [
          u[0] - v[0],
          u[1] - v[1],
          u[2] - v[2],
        ];
        const contact = contacts.find(({ id }) => id === spot.id);
        const normal: readonly [number, number, number] = contact?.normal ??
          [0, 0, 0];
        const meets: number = Math.sqrt(approach[0] * approach[0] + approach[1] * approach[1] + approach[2] * approach[2]) +
          weight * length;
        const strikes: boolean = kept.length === 0 &&
          meets * meets > 2 * weight * RISES * distance;
        if (opens && strikes) {
          const contactDepth: number = contact?.depth ?? 0;
          hits.push({
            meet,
            depth: contactDepth,
            sinks: contactDepth,
            first: 0,
            force: [0, 0, 0],
            place,
            normal,
            approach,
            strikes,
            turns: false,
            spot,
          });
          continue;
        }
        const spring = pushSpring(way, give, Infinity);
        addGrips(system, gripsAt(meet, place), spring.force, spring.stiffness);
        const apart: number = Math.sqrt(
          way[0] * way[0] + way[1] * way[1] + way[2] * way[2],
        );
        hits.push({
          meet,
          depth: apart,
          sinks: apart,
          first: 0,
          force: spring.force,
          place,
          normal,
          approach,
          strikes,
          turns: false,
          spot,
        });
      }
      continue;
    }

    const sunkSpots: readonly ILooseSpot[] = rule.layers.length === 0
      ? kept.filter(({ sunk }) => sunk > 0)
      : [];
    const preparedLayers: ReturnType<typeof prepareLayers> | undefined = rule.layers.length > 0
      ? (rule.preparedLayers ?? prepareLayers(rule.layers))
      : undefined;
    const borne: IBorne[] = [];
    for (const contact of contacts) {
      if (contact.depth <= 0) continue;
      const [x, y, z]: readonly number[] = contact.place;
      const foot: readonly [number, number, number] = turnInto(
        after,
        0,
        x - after[0],
        y - after[1],
        z - after[2],
      );
      let old: ILooseSpot | undefined = rule.layers.length === 0
        ? kept.find(({ id }) => id === contact.id)
        : kept.length === 0
          ? undefined
          : {
              ...nearestOf(kept, foot),
              slip: readSlip(kept, foot),
              foot,
              sunk: 0,
            };
      // If a face-clipping feature ID flipped on a continuing non-approaching overlap, preserve its sunk depth
      // without letting a newly approaching contact steal another feature's depth and skip impact.
      if (!old && sunkSpots.length > 0) {
        const near: ILooseSpot = nearestOf(sunkSpots, foot);
        const dx: number = foot[0] - near.foot[0];
        const dy: number = foot[1] - near.foot[1];
        const dz: number = foot[2] - near.foot[2];
        const reach: number = 4 * distance;
        if (
          contact.depth <= near.sunk &&
          dx * dx + dy * dy + dz * dz <= reach * reach
        ) {
          const ua = readSpeed(frames[a][0], contact.place);
          const vb = readSpeed(frames[b][0], contact.place);
          const approach: number =
            contact.normal[0] * (ua[0] - vb[0]) +
            contact.normal[1] * (ua[1] - vb[1]) +
            contact.normal[2] * (ua[2] - vb[2]);
          if (approach <= 0)
            old = { ...near, id: contact.id, slip: [0, 0, 0], foot };
        }
      }
      if (old && contact.depth <= old.sunk) {
        lying.push({
          ...old,
          kind: "lies",
          slip: [0, 0, 0],
          sunk: contact.depth,
          slides: false,
        });
        continue;
      }
      const depth: number = contact.depth - (old?.sunk ?? 0);
      // A corner that is cut off to nothing bears nothing.
      const pressed = rule.layers.length > 0 && contact.area <= 0
        ? { force: 0, give: Infinity, first: depth / 2 }
        : pressMatter(rule, from.give, contact, depth, preparedLayers);
      borne.push({ contact, foot, old, depth, pressed });
    }
    const blow: IBlow | null = isSoft(rule) ? readBlow(meet, borne) : null;
    const pushed: readonly ILooseHit[] = borne.map((point) =>
      push(meet, point, give, blow),
    );
    hits.push(...pushed);
    // A firm surface has no patch. The give that stands for it belongs to the steps and to no matter.
    const wides: readonly number[] = borne.map(
      ({ contact: { round }, depth }) => (isSoft(rule)
        ? Math.min(round, Math.sqrt(2 * round * depth))
        : 0),
    );
    if (
      rule.rolling === 0 &&
      (rule.friction === 0 ||
      wides.every((wide) => wide === 0))
    )
      continue;
    const { reach: lever } = rigids[solids[a].rigid];
    const roll: ILooseRoll | null = writeRoll(
      system,
      meet,
      pushed,
      wides,
      gripsAt(meet, [0, 0, 0]),
      frames,
      give / (lever * lever),
      own.find(({ kind }) => kind === "rolls"),
      reach,
    );
    if (roll) rolls.push(roll);
  }
  return { hits, lying, rolls, predicted };

  /** What all points of a pair stop together, seen from the middle of their push. */
  function readBlow(meet: ILooseMeet, borne: readonly IBorne[]): IBlow {
    const [place, normal]: [number[], number[]] = [
      [0, 0, 0],
      [0, 0, 0],
    ];
    let [whole, stiffness]: [number, number] = [0, 0];
    for (const { contact, depth, pressed: { force } } of borne) {
      whole += force;
      stiffness += force / depth;
      for (let axis: number = 0; axis < 3; ++axis) {
        place[axis] += force * contact.place[axis];
        normal[axis] += force * contact.normal[axis];
      }
    }
    const size: number = Math.sqrt(
      normal[0] * normal[0] + normal[1] * normal[1] + normal[2] * normal[2],
    );
    if (whole <= 0 || size === 0) return { mass: 0, stiffness: 0 };
    return {
      stiffness,
      mass: measureInert(
        one,
        meet,
        states,
        second,
        place.map((value) => value / whole),
        normal.map((value) => value / size),
        yieldCache,
      ),
    };
  }

  function push(
    meet: ILooseMeet,
    { contact, foot, old, depth, pressed }: IBorne,
    pliant: number,
    blow: IBlow | null,
  ): ILooseHit {
    const { id, normal, area, growth, part, depth: whole } = contact;
    const give: number = pliant / part;
    const { a, b, rule } = meet;
    const sunk: number = old?.sunk ?? 0;
    const after: Float64Array = frames[b][1];
    // From the middle of the overlap to where both give way alike.
    const off: number = whole / 2 - pressed.first - sunk / 2;
    const place: readonly [number, number, number] = [
      contact.place[0] + off * normal[0],
      contact.place[1] + off * normal[1],
      contact.place[2] + off * normal[2],
    ];
    const u: readonly [number, number, number] = readSpeed(frames[a][0], place);
    const v: readonly [number, number, number] = readSpeed(frames[b][0], place);
    const closes: number = normal[0] * (u[0] -
      v[0]) + normal[1] * (u[1] -
      v[1]) + normal[2] * (u[2] -
      v[2]) +
      weight * length;
    // How deep a blow goes into an even spring. Nobody sees one that is less, so it is resolved at once.
    const taken: boolean = blow !== null &&
      (rule.layers.length > 0 ||
      closes * Math.sqrt(blow.mass * (rule.give ?? 0)) > RISES * distance);
    const strikes: boolean = !taken &&
      (!old ||
      old.kind === "lies") &&
      closes > 0 &&
      closes * closes > 2 * weight * RISES * distance;
    const slip: readonly [number, number, number] = [
      u[0] - v[0],
      u[1] - v[1],
      u[2] - v[2],
    ];
    const slides: boolean = countsSliding(
      rule,
      !old || old.kind === "lies" ? null : old.slides,
      slip,
      normal,
      2 * weight * RISES * distance,
    );
    if (opens && strikes)
      return { meet, depth, sinks: depth, first: pressed.first, force: [0, 0, 0], place, normal, approach: slip, strikes, turns: false, spot: { a, b, id, kind: "touches", slip: [0, 0, 0], foot, sunk: whole, slides } };

    const q: readonly [number, number, number] = readSpeed(frames[a][1], place);
    const r: readonly [number, number, number] = readSpeed(after, place);
    const goes: readonly [number, number, number] = [
      q[0] - r[0],
      q[1] - r[1],
      q[2] - r[2],
    ];
    const rate: number = normal[0] * goes[0] +
      normal[1] * goes[1] +
      normal[2] * goes[2];
    // Critically damp overdamped inelastic contacts during compression so static placement settles cleanly,
    // while retaining the full damping ratio during unloading to suppress rebound.
    const late: number = blow
      ? readRunOut(
          rate > 0 && rule.ratio > 1 && !isEased(rule.sides, pressed.first, depth)
            ? { sides: null, ratio: 1 }
            : rule,
          pressed.first,
          depth,
          blow.mass,
          blow.stiffness,
        )
      : 0;
    const { press, climb } = easePress(
      pressed.force,
      1 / pressed.give + (area > 0 ? (growth * pressed.force) / area : 0),
      depth,
      rate,
      late,
      reach,
    );
    const friction: number = slides ? rule.sliding : rule.friction;
    const slid: readonly number[] = turnBy(after, old?.slip ?? [0, 0, 0]);
    const way: readonly [number, number, number] = wayAt(meet, place);
    const wx: number = way[0] + slid[0];
    const wy: number = way[1] + slid[1];
    const wz: number = way[2] + slid[2];
    const rise: number = wx * normal[0] +
      wy * normal[1] +
      wz * normal[2];
    const across: [number, number, number] = [wx - rise * normal[0], wy - rise * normal[1], wz - rise * normal[2]];
    let spring = pushSpring(across, give, friction * press);
    // A small trial pressure at a slow foot can put it on the sliding
    // branch while the support is forming. Try sticking once per point.
    // The next round must check the Coulomb limit at the corrected pose.
    if (trials && spring.slips && !slides && friction > 0 &&
        dotAcross(slip, slip, normal) <= 2 * weight * RISES * distance && !trials.get(meet)?.has(id)) {
      let tried = trials.get(meet);
      if (!tried) {
        tried = new Set();
        trials.set(meet, tried);
      }
      tried.add(id);
      spring = pushSpring(across, give, Infinity);
      predicted = true;
    }
    const stays: boolean = staysSliding(
      rule,
      slides,
      spring.slips,
      slip,
      goes,
      normal,
      2 * weight * RISES * distance,
    );
    const force: [number, number, number] = [0, 0, 0];
    const stiffness: number[] = [0, 0, 0, 0, 0, 0, 0, 0, 0];
    for (let row: number = 0; row < 3; ++row) {
      force[row] = spring.force[row] - press * normal[row];
      const own: number = spring.stiffness[3 *
        row] * normal[0] +
        spring.stiffness[3 * row +
        1] * normal[1] +
        spring.stiffness[3 * row +
        2] * normal[2];
      for (let column: number = 0; column < 3; ++column)
        // The part along the normal is that of the push itself.
        stiffness[3 * row +
          column] = spring.stiffness[3 * row +
          column] - own * normal[column]
          + (normal[row] +
            (spring.slips ? friction * spring.along[row] : 0)) * normal[column] * climb;
    }
    const grips: readonly ILooseGrip[] = gripsAt(meet, place);
    addGrips(system, grips, force, stiffness, listAnswering(grips, rule.still));
    return {
      meet,
      sinks: depth,
      first: pressed.first,
      force,
      place,
      normal,
      approach: slip,
      strikes,
      turns: stays !== slides,
      depth: rule.layers.length > 0 ? (from.give / part) * press : depth,
      spot: {
        a,
        b,
        id,
        kind: "touches",
        slip: turnInto(
          after,
          0,
          -give * spring.force[0],
          -give * spring.force[1],
          -give * spring.force[2],
        ),
        foot,
        sunk,
        slides: stays,
      },
    };
  }
}

/** Number of the one point at which something that passes is held back. */
const INSIDE: number = -2;

/** A point at which both press each other, before the speeds count. */
interface IBorne {
  readonly contact: ILooseContact;
  readonly foot: readonly [number, number, number];
  readonly old: ILooseSpot | undefined;

  /** Metres that press. */
  readonly depth: number;
  readonly pressed: ReturnType<typeof pressMatter>;
}

/** What a pair that gives way has to stop. */
interface IBlow {
  /** Kilograms. */
  readonly mass: number;

  /** Newtons for each metre of depth. */
  readonly stiffness: number;
}

/** The point that stood nearest to a place in the second solid. */
function nearestOf(
  spots: readonly ILooseSpot[],
  place: readonly number[],
): ILooseSpot {
  function apart({ foot }: ILooseSpot): number {
    return squared(place[0] - foot[0]) +
      squared(place[1] - foot[1]) +
      squared(place[2] - foot[2]);
  }
  return spots.reduce((nearest, spot) => (apart(spot) < apart(nearest)
    ? spot
    : nearest));
}

function turnBy(
  frame: Float64Array,
  [x, y, z]: readonly [number, number, number],
): readonly number[] {
  return turnVector(frame, { x, y, z }, 1);
}

function pointOf(
  frame: Float64Array,
  [x, y, z]: readonly [number, number, number],
): readonly [number, number, number] {
  return readPoint(frame, 0, { x, y, z });
}
