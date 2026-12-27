import type { ILooseCase } from "./ILooseCase";
import type { ILooseFoot } from "./ILooseFoot";
import type { ILooseGrip } from "./ILooseGrip";
import type { ILooseLapPair } from "./ILooseLapPair";
import type { ILooseLapTouch } from "./ILooseLapTouch";
import type { ILooseRule } from "./ILooseRule";
import type { ILooseState } from "./ILooseState";
import type { ILooseSystem } from "./ILooseSystem";
import type { ILooseWeave } from "./ILooseWeave";
import { RISES } from "./RISES";
import { addGripBlocks } from "./addGripBlocks";
import { addGrips } from "./addGrips";
import { areaOfContact } from "./areaOfContact";
import { countsFoot } from "./countsFoot";
import { countsSliding } from "./countsSliding";
import { easePress } from "./easePress";
import { isSoft } from "./isSoft";
import { listAnswering } from "./listAnswering";
import { nearOf } from "./nearOf";
import { prepareLayers } from "./prepareLayers";
import { pressMatter } from "./pressMatter";
import { pushSpring } from "./pushSpring";
import { readDampingRatio } from "./readDampingRatio";
import { readFoot } from "./readFoot";
import { readRunOut } from "./readRunOut";
import { staysSliding } from "./staysSliding";

/** Nothing of the speed is left in the step itself where both are firm. A rebound follows behind the step. */
const FIRM: Pick<ILooseRule, "sides" | "ratio"> = {
  sides: null,
  ratio: readDampingRatio(0),
};

/**
 * Write what cords do to each other, and one cord to itself.
 *
 * The laws are those of a cord on a solid: one push along the way between both middles, one friction
 * that holds up to its limit, and the same two numbers for a touch that holds and one that slides. Both
 * sides get the opposite force, each at the points of its piece, so nothing is gained or lost. A cord that
 * does not answer gets none.
 *
 * Each point pushes against the nearest place of the other cord. A piece pushes against a piece only by how
 * much deeper both lie in each other than their ends do. So two cords that lie side by side are held at
 * their points and two that cross at one place there, without a jump between the two cases. That push falls
 * where the deepest of these ends goes in, which the system has to know.
 *
 * Two round bodies that cross each other touch as a ball of the mean of their radii does, and two that lie
 * side by side as a cylinder on a plane.
 *
 * @param laps What may touch in this step.
 * @param places Present places of all points.
 * @param from The state at the begin of the step.
 * @param length Seconds of the step.
 * @param old Places that a point would have at the end if it came to rest at once.
 * @param reach Seconds that turn a way from `old` into a speed.
 * @param held Shares and way at which something that sticks was caught in this step. They are kept over
 *   the rounds.
 * @reference Johnson, Contact Mechanics, 1985, section 4.2: the relative curvature of two cylinders that
 *   lie along or across each other.
 */
export function writeLaps(
  one: ILooseCase,
  weave: ILooseWeave,
  system: ILooseSystem,
  laps: readonly ILooseLapPair[],
  places: Float64Array,
  from: ILooseState,
  length: number,
  old: Float64Array,
  reach: number,
  held: Map<ILooseLapPair, { readonly feet: readonly [number, number]; readonly anchor: readonly [number, number, number] }>,
): IWritten {
  const { props: { gravity }, cords, owners, masses, radii, pieces, lengths, distance: tolerance } = one;
  const weight: number = Math.sqrt(
    gravity.x * gravity.x + gravity.y * gravity.y + gravity.z * gravity.z,
  );
  function gripsOf({ points, shares }: ILooseFoot): readonly ILooseGrip[] {
    return points.map((point, k) => ({
      node: system.points[point],
      point,
      share: shares[k],
      arm: null,
    }));
  }
  /** Of what only resists, at how many places each two cords lie in each other. */
  const inside: Map<ILooseLapPair["cross"], number> = new Map();
  for (const { a, b, cross, gone } of laps)
    if (
      cross.rule.kind === "passes" &&
      !gone &&
      readFoot(one, a, b, places).length < cross.near
    )
      inside.set(cross, (inside.get(cross) ?? 0) + 1);

  const touches: ILooseLapTouch[] = [];
  const sunk: Map<ILooseLapPair, number> = new Map();
  const preparedByRule: Map<ILooseRule, ReturnType<typeof prepareLayers>> = new Map();
  for (const pair of laps) {
    const { a, b, cross, last, gone } = pair;
    const { first, rule } = cross;
    if (gone) continue;
    const near: number = nearOf(one, cross, a);
    const mark: number = last?.mark ?? 0;
    // What is stuck on the piece beside this one holds there.
    if (last && mark === 3 && (last.a !== a || last.b !== b)) continue;
    const middle: boolean = rule.kind === "passes";
    const caught = last && mark === 3 ? last : held.get(pair);
    const foot: ILooseFoot = readFoot(one, a, b, places, caught?.feet);
    const whole: boolean = a >= masses.length;
    if (
      !whole &&
      !caught &&
      !countsFoot(one, weave, a, b, foot.feet[1], places)
    )
      continue;

    let depth: number = near - foot.length;
    /** The end that lies deepest in the other piece. */
    let deeper: ILooseFoot | null = null;
    if (whole && !middle && !caught) {
      const own: number = a - masses.length;
      let most: number = 0;
      for (
        const [item, other] of
        [
          [pieces[2 * own], b],
          [pieces[2 * own + 1], b],
          [pieces[2 * b], own],
          [pieces[2 * b + 1], own],
        ]
      ) {
        const end: ILooseFoot = readFoot(one, item, other, places);
        const into: number = nearOf(one, cross, item) - end.length;
        if (into > most) [most, deeper] = [into, end];
      }
      depth -= most;
    }
    const free: number = Math.max(0, Math.min(last?.sunk ?? 0, depth));
    if (free > 0) sunk.set(pair, free);
    depth -= free;
    const sticks: boolean = caught !== undefined ||
      (rule.kind === "sticks" &&
      depth > 0);
    if (depth <= 0 && !sticks) continue;

    const { up, points, shares } = foot;
    /** Whether the piece `a` lies on the first cord of the rule. */
    const inOrder: boolean = owners[points[0]] === first;
    const grips: readonly ILooseGrip[] = gripsOf(foot);
    const pushed: readonly ILooseGrip[] = listAnswering(
      grips,
      rule.still === null || inOrder ? rule.still : rule.still === 0 ? 1 : 0,
    );
    /** How a number of each point adds up to that of the first side against the second. */
    function apart(all: Float64Array): readonly [number, number, number] {
      const [x, y, z]: readonly number[] = [0, 1, 2].map((axis) =>
        points.reduce(
          (sum, point, k) => sum + shares[k] * all[3 * point + axis],
          0,
        ),
      );
      return [x, y, z];
    }
    const slip: readonly [number, number, number] = apart(from.speeds);
    const meets: number = weight * length +
      (sticks ? Math.sqrt(slip[0] * slip[0] + slip[1] * slip[1] + slip[2] * slip[2]) : -(up[0] * slip[0] + up[1] * slip[1] + up[2] * slip[2]));
    const strikes: boolean = mark === 0 &&
      !middle &&
      !isSoft(rule) &&
      meets > 0 &&
      meets * meets > 2 * weight * RISES * tolerance;
    const give: number = rule.give ?? from.give;
    const force: [number, number, number] = [0, 0, 0];
    const stiffness: number[] = [0, 0, 0, 0, 0, 0, 0, 0, 0];
    let anchor: readonly [number, number, number];
    let [slides, stays]: [boolean, boolean] = [false, false];
    if (sticks) {
      // Both are caught where their surfaces meet, however far the step had gone on behind it.
      const kept: readonly [number, number, number] = caught?.anchor ??
        [Math.max(near, foot.length) * up[0], Math.max(near, foot.length) * up[1], Math.max(near, foot.length) * up[2]];
      if (!caught) held.set(pair, { feet: foot.feet, anchor: kept });
      const way: [number, number, number] = [
        foot.way[0] - kept[0],
        foot.way[1] - kept[1],
        foot.way[2] - kept[2],
      ];
      const spring = pushSpring(way, give, Infinity);
      for (let axis: number = 0; axis < 3; ++axis)
        force[axis] = spring.force[axis];
      for (let k: number = 0; k < 9; ++k) stiffness[k] = spring.stiffness[k];
      depth = Math.sqrt(way[0] * way[0] + way[1] * way[1] + way[2] * way[2]);
      anchor = kept;
    } else {
      const [radius, other]: readonly number[] = [
        whole
          ? cords[owners[pieces[2 * (a - masses.length)]]].radius
          : radii[a],
        cords[owners[pieces[2 * b]]].radius,
      ];
      // Of two cords side by side the points of both push, so each stands for half of its length.
      const long: number = whole
        ? 0
        : weave.chains.around[a].reduce(
            (sum, piece) => sum + lengths[piece] / 2,
            0,
          );
      const lies = rule.layers.length === 0 || middle
        ? { area: 0, growth: 0 }
        : areaOfContact(
            whole
              ? { edge: 0, round: 1, radius: Math.sqrt(radius * other) }
              : {
                  edge: long,
                  round: 0,
                  radius: (radius * other) / (radius + other),
                },
            depth,
          );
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
      const [now, before]: readonly (readonly [number, number, number])[] = [
        apart(places),
        apart(old),
      ];
      const goes: readonly number[] = now.map(
        (value, axis) => (value - before[axis]) / reach,
      );
      const rate: number = -(up[0] * goes[0] +
        up[1] * goes[1] +
        up[2] * goes[2]);
      slides =
        !middle && countsSliding(rule, mark === 0 ? null : mark === 5, slip, up, 2 * weight * RISES * tolerance);
      const friction: number = slides ? rule.sliding : rule.friction;
      const lightness: number = pushed.reduce(
        (sum, { node, point, share }) => sum + (node < 0 ? 0 : (share * share) / masses[point]),
        0,
      );
      const late: number = middle || lightness === 0
        ? 0
        : readRunOut(
            isSoft(rule) ? rule : FIRM,
            pressed.first,
            depth,
            1 / lightness,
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
      if (rule.layers.length > 0) depth = from.give * push;
      const most: number = middle
        ? rule.resists / inside.get(pair.cross)!
        : friction * push;
      // The way of the matter in this step, on top of how far it had drawn the spring.
      const begun: readonly [number, number, number] = apart(from.places);
      const drawn: readonly number[] = mark === 1 || mark === 5
        ? last!.anchor
        : [0, 0, 0];
      const way: readonly number[] = now.map(
        (value, axis) => value - begun[axis] + drawn[axis],
      );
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
      if (deeper) {
        const out: readonly [number, number, number] = deeper.up;
        const eased: readonly number[] = up.map(
          (value, axis) => deepen * (value - (spring.slips ? friction * spring.along[axis] : 0)),
        );
        addGripBlocks(
          system,
          pushed,
          gripsOf(deeper),
          eased.flatMap((value) => [
            -value * out[0],
            -value * out[1],
            -value * out[2],
          ]),
        );
      }
      stays =
        !middle && staysSliding(rule, slides, spring.slips, slip, goes, up, 2 * weight * RISES * tolerance);
      anchor =
        [-give * spring.force[0], -give * spring.force[1], -give * spring.force[2]];
    }
    addGrips(system, grips, force, stiffness, pushed);

    const sign: 1 | -1 = inOrder ? 1 : -1;
    const spot: readonly number[] = [0, 1, 2].map((axis) =>
      shares.slice(-2).reduce(
        (sum, share, k) => sum - share * places[3 * [pieces[2 * b], pieces[2 * b + 1]][k] + axis],
        foot.way[axis] / 2,
      ),
    );
    touches.push({
      pair,
      depth,
      anchor,
      feet: foot.feet,
      strikes,
      slides: stays,
      turns: stays !== slides,
      place: [spot[0], spot[1], spot[2]],
      normal: [-sign * up[0], -sign * up[1], -sign * up[2]],
      approach: [sign * slip[0], sign * slip[1], sign * slip[2]],
      force: [-sign * force[0], -sign * force[1], -sign * force[2]],
    });
  }
  return { touches, sunk };
}

/** What two pieces of cords do to each other in a round, and what stays of the overlaps of the begin. */
interface IWritten {
  readonly touches: readonly ILooseLapTouch[];

  /** Metres of an overlap that push nothing, for each pair that has some. */
  readonly sunk: ReadonlyMap<ILooseLapPair, number>;
}
