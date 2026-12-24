import type * as Geometry from "@automovie/geometry";
import type {
  IAutoMovieResolveContactEvents,
  IAutoMovieVector3,
} from "@automovie/interface";
import type * as Physics from "@automovie/physics";
import assert from "node:assert/strict";

import type { IMotionRow } from "../IMotionRow.ts";
import type { IMotionWorkload } from "../IMotionWorkload.ts";
import { digest } from "../internal/digest.ts";
import { measure } from "../internal/measure.ts";

interface ISource {
  readonly geometry: typeof Geometry;
  readonly physics: typeof Physics;
  /** Seconds within which the search promises an event. */
  readonly tolerance: number;
}

/** One found contact, as a row carries it. */
interface IEvent {
  readonly mover: string;
  readonly against: string;
  readonly time: number;
}

const DURATION = 1;
const RATE = 60;
const TARGET_RADIUS = 0.25;
const MOVER_RADIUS = 0.08;

/** Metres a mover travels in the second. */
const TRAVEL = 0.75;

/** How the targets stand: in pairs far apart, or in one close grid that is not quite regular. */
const LAYOUTS = {
  sparse: { spacing: 6, pair: 0.75, jitter: 0 },
  dense: { spacing: 0.85, pair: 0, jitter: 0.08 },
} as const;

/**
 * The first instants at which moving shapes meet standing ones.
 *
 * @todo Waits for the search of `physics` that takes two moving sets of shapes
 *   from any models. Then the movers and the targets are the subjects of
 *   `createCast` with a declared strike, a ball and a door, and the spheres go.
 */
export const movingContacts: IMotionWorkload<ISource> = {
  name: "moving-contacts",
  inputs: [{ layout: Object.keys(LAYOUTS), count: ["2", "8", "100", "300"] }],
  load: (read: IMotionWorkload.IRead): ISource => ({
    geometry: read<typeof Geometry>("@automovie/geometry"),
    physics: read<typeof Physics>("@automovie/physics"),
    // @todo Waits for `physics` to publish this tolerance beside `prepareResolveEvents`.
    tolerance: read<{ CONTACT_IMPACT_SCAN_RESOLUTION: number }>(
      "../../../../packages/physics/src/internal/continuous-contact/CONTACT_IMPACT_SCAN_RESOLUTION.ts",
    ).CONTACT_IMPACT_SCAN_RESOLUTION,
  }),
  async run(
    { geometry, physics, tolerance }: ISource,
    { input, seed, report }: IMotionWorkload.ITrial,
  ): Promise<void> {
    const count: number = Number(input.count);
    const layout: typeof LAYOUTS[keyof typeof LAYOUTS] = LAYOUTS[input.layout as keyof typeof LAYOUTS];
    const places: IAutoMovieVector3[] = place(layout, count, (
      index: number,
    ): number =>
      geometry.AutoMovieGeometryMath.seededValue(seed, index));
    const bodies: IAutoMovieResolveContactEvents.IBody[] = places.map(target);
    const weapons: IAutoMovieResolveContactEvents.IWeapon[] = places.map(mover);
    const build = measure(() => physics.AutoMoviePhysicsCompositionContact.prepareResolveEvents({
      weapons, bodies, step: 1 / RATE,
    }));
    const cold = measure(() => build.value(0, DURATION));
    const warm = measure(() => build.value(0, DURATION));
    assert.deepEqual(warm.value, cold.value);
    const events: IEvent[] = warm.value.map(({ weapon, against, time }) => ({ mover: weapon, against, time }));
    report({
      outcome: "measured",
      inputHash: digest([places, DURATION, RATE, TARGET_RADIUS, MOVER_RADIUS, TRAVEL]),
      build: build.timing,
      firstSearch: cold.timing,
      repeatSearch: warm.timing,
      events,
      tolerance,
    });
  },
  required: () => ["build", "firstSearch", "repeatSearch", "events", "tolerance"],
  compare(base: IMotionRow, head: IMotionRow): readonly string[] {
    const former: readonly IEvent[] = base.events as readonly IEvent[];
    const latter: readonly IEvent[] = head.events as readonly IEvent[];
    const named = (events: readonly IEvent[]): string =>
      JSON.stringify(events.map((
        { mover, against }: IEvent,
      ): [string, string] => [mover, against]));
    if (named(former) !== named(latter)) return ["the contacts differ"];
    return former.flatMap((
      { mover, against, time }: IEvent,
      index: number,
    ): string[] => {
      const apart: number = Math.abs(latter[index]!.time - time);
      return apart > (head.tolerance as number) ? [`${mover} meets ${against} ${apart} s apart`] : [];
    });
  },
};

function place(
  layout: typeof LAYOUTS[keyof typeof LAYOUTS],
  count: number,
  random: (index: number) => number,
): IAutoMovieVector3[] {
  const side: number = layout.pair > 0 ? 2 : 1;
  const columns: number = Math.max(
    2,
    Math.ceil(Math.sqrt(Math.ceil(count / side))),
  );
  return Array.from({ length: count }, (
    _: unknown,
    index: number,
  ): IAutoMovieVector3 => {
    const cell: number = Math.floor(index / side);
    return {
      x: cell % columns * layout.spacing + index % side * layout.pair + (random(index * 2) - 0.5) * layout.jitter,
      y: 1,
      z: Math.floor(cell / columns) * layout.spacing + (random(index * 2 + 1) - 0.5) * layout.jitter,
    };
  });
}

function target(
  at: IAutoMovieVector3,
  index: number,
): IAutoMovieResolveContactEvents.IBody {
  const bounds: IAutoMovieResolveContactEvents.IBounds = around(
    at,
    at,
    TARGET_RADIUS,
  );
  return {
    id: `target-${index}`,
    distance: ({ x, y, z }: IAutoMovieVector3): number => Math.hypot(x - at.x, y - at.y, z - at.z) - TARGET_RADIUS,
    speed: () => (): number => 0,
    bounds: (): IAutoMovieResolveContactEvents.IBounds => bounds,
  };
}

/** A sphere that leaves its own target and goes straight for a second, each second one the other way. */
function mover(
  at: IAutoMovieVector3,
  index: number,
): IAutoMovieResolveContactEvents.IWeapon {
  const way: number = index % 2 === 0 ? 1 : -1;
  const start: number = at.x + way * (TARGET_RADIUS + MOVER_RADIUS + 0.05);
  const position = (time: number): IAutoMovieVector3 =>
    ({
      ...at,
      x: start + way * TRAVEL * Math.max(0, Math.min(1, time / DURATION)),
    });
  return {
    id: `mover-${index}`,
    owner: `target-${index}`,
    radius: MOVER_RADIUS,
    start: 0,
    end: DURATION,
    position,
    speed: () => (): number => TRAVEL / DURATION,
    bounds: (
      from: number,
      to: number,
    ): IAutoMovieResolveContactEvents.IBounds =>
      around(position(from), position(to), MOVER_RADIUS),
  };
}

/** The box about a sphere at two places. */
function around(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  radius: number,
): IAutoMovieResolveContactEvents.IBounds {
  return {
    min: {
      x: Math.min(a.x, b.x) - radius,
      y: Math.min(a.y, b.y) - radius,
      z: Math.min(a.z, b.z) - radius,
    },
    max: {
      x: Math.max(a.x, b.x) + radius,
      y: Math.max(a.y, b.y) + radius,
      z: Math.max(a.z, b.z) + radius,
    },
  };
}
