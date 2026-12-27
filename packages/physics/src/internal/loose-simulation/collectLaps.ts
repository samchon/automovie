import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseCross } from "./ILooseCross";
import type { ILooseFrame } from "./ILooseFrame";

/**
 * List where loose parts first met each other or themselves and where two that stuck let go, and the pairs that
 * met without a statement.
 *
 * Of the many touches of two of them the first one is an event. What it hands over is what its first step does. Where
 * their materials differ from place to place, each two of these that met are listed.
 */
export function collectLaps(
  { matters }: Pick<ILooseCase, "matters">,
  frames: readonly ILooseFrame[],
): Pick<AutoMoviePhysicsLooseSimulation.ISimulated, "events" | "assumed"> {
  const events: AutoMoviePhysicsLooseSimulation.IEvent[] = [];
  const assumed: AutoMoviePhysicsLooseSimulation.IAssumed[] = [];
  const met: Set<string> = new Set();
  const taken: Set<string> = new Set();
  for (const steps of new Set(frames.map((frame) => frame.steps)))
    for (const { second, length, laps, unlapped } of steps) {
      const crosses: ReadonlySet<ILooseCross> = new Set(
        laps.map(({ pair }) => pair.cross),
      );
      for (const cross of crosses) {
        const { first, second: other, rule: { statement, friction, sliding, restitution } } = cross;
        const [a, b]: readonly AutoMoviePhysicsLooseSimulation.IPart[] = [
          matters[first].part,
          matters[other].part,
        ];
        const numbers: string = `${first}/${other}/${friction}/${sliding}/${restitution}`;
        if (statement < 0 && !taken.has(numbers)) {
          taken.add(numbers);
          assumed.push({ a, b, friction, sliding, restitution });
        }
        if (met.has(`${first}/${other}`)) continue;
        met.add(`${first}/${other}`);
        const own = laps.filter(
          ({ pair }) => pair.cross.first === first && pair.cross.second === other,
        );
        const sizes: readonly number[] = own.map(({ force: [x, y, z] }) =>
          Math.sqrt(x * x + y * y + z * z),
        );
        const whole: number = sizes.reduce((sum, size) => sum + size, 0);
        /** The mean of a vector over all places, each by the size of its push. */
        function mean(
          read: (index: number) => readonly number[],
        ): readonly number[] {
        return whole > 0
          ? [0, 1, 2].map((axis) =>
              sizes.reduce(
                (sum, size, index) => sum + (size / whole) * read(index)[axis],
                0,
              ),
            )
          : read(0);
      }
        const [x, y, z]: readonly number[] = mean((index) => own[index].place);
        const goes: readonly number[] = mean((index) => own[index].approach);
        const out: readonly number[] = mean((index) => own[index].normal);
        const size: number = Math.sqrt(
          out[0] * out[0] + out[1] * out[1] + out[2] * out[2],
        );
        // Pushes from opposite sides alike have no direction together, and the first one stands for them.
        const [u, v, w]: readonly number[] = size > 0
          ? out.map((value) => value / size)
          : own[0].normal;
        const [p, q, r]: readonly number[] = [0, 1, 2].map(
          (axis) => length * own.reduce((sum, { force }) => sum + force[axis], 0),
        );
        events.push({
          second,
          statement,
          kind: "impact",
          a,
          b,
          point: { x, y, z },
          impulse: { x: p, y: q, z: r },
          normal: { x: u, y: v, z: w },
          speed: Math.max(0, u * goes[0] + v * goes[1] + w * goes[2]),
        });
      }
      for (const { cross, place: [x, y, z] } of unlapped)
        events.push({
          second, statement: cross.rule.statement, kind: "parted", a: matters[cross.first].part, b: matters[cross.second].part, point: { x, y, z },
          impulse: { x: 0, y: 0, z: 0 }, normal: null, speed: null,
        });
    }
  return { events, assumed };
}
