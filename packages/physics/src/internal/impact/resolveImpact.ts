import {
  AutoMovieGeometryDisjointSetOperations as Sets,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieStagingResult,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { AutoMoviePhysicsImpact } from "../../services/AutoMoviePhysicsImpact";
import type { IFinding } from "../findings/IFinding";
import { answerWith } from "../findings/answerWith";
import { takeAnswer } from "../findings/takeAnswer";
import type { IImpactBody } from "./IImpactBody";
import type { IImpactContact } from "./IImpactContact";
import type { IImpactSystem } from "./IImpactSystem";
import type { IImpactTouch } from "./IImpactTouch";
import type { IProjectedJoins } from "./IProjectedJoins";
import { checkDeparture } from "./checkDeparture";
import { composeImpactSystem } from "./composeImpactSystem";
import { directTouch } from "./directTouch";
import { dropJoin } from "./dropJoin";
import { findLoosenedJoin } from "./findLoosenedJoin";
import { invertTouch } from "./invertTouch";
import { prepareContacts } from "./prepareContacts";
import { prepareImpactBody } from "./prepareImpactBody";
import { projectJoins } from "./projectJoins";
import { pushBodies } from "./pushBodies";
import { pushImpactRow } from "./pushImpactRow";
import { readImpactAfter } from "./readImpactAfter";
import { readImpactTouch } from "./readImpactTouch";
import { resolveRounds } from "./resolveRounds";
import { spanTouch } from "./spanTouch";
import { tellImpact } from "./tellImpact";
import { writeImpactRows } from "./writeImpactRows";

/**
 * Resolve everything that meets at one second, in the unknown speeds of the bodies.
 *
 * Each body gives its mass matrix once. A touch, a bound of a joint and a held direction
 * are rows in its unknown speeds. Declared pushes change the speeds first, then the
 * joins are taken out of the rows, and the touches of each group of bodies that hang
 * together are resolved in rounds. All moments are about the mean of the places where
 * something acts, so rounding does not grow with the distance from the world's origin.
 *
 * Every request has an answer. Of two joins that exclude each other the first in the list
 * holds. A departure that nothing gives is left out, and the bodies then meet with the speeds
 * that they have.
 *
 * @reference RBDL 7dfbd4b1e8ce (zlib), src/Constraints.cc, `ComputeConstraintImpulsesDirect`:
 *   impulses and speeds from one symmetric system, method only; https://github.com/rbdl/rbdl
 */
export function resolveImpact(
  props: AutoMoviePhysicsImpact.IProps,
): IAutoMovieStagingResult<AutoMoviePhysicsImpact.IImpact, AutoMoviePhysicsImpact.IImpact> {
  const { bodies, joins, pushes, wanted } = props;
  const told: IFinding[] = [];
  /** Answer what the bodies do without the wish, beside why it is left out. */
  function dropWish(
    finding: IFinding | null,
  ): ReturnType<typeof resolveImpact> {
    const own: IFinding[] = finding ? [...told, finding] : [...told];
    const beside: IFinding[] = [];
    const value: AutoMoviePhysicsImpact.IImpact = takeAnswer(
      resolveImpact({ ...props, wanted: null }),
      beside,
    );
    // What stands against the request itself is found again without the wish.
    return answerWith(value, [
      ...own,
      ...beside.filter(({ reason }) => !own.some((one) => one.reason === reason)),
    ]);
  }

  const places: readonly Vector[] = [...props.touches, ...joins, ...pushes].map(
    ({ point }) => point,
  );
  const origin: Vector = places.length ? V.mean(places) : V.create();
  const touches: readonly IImpactTouch[] = props.touches.map((given, index) => {
    const lies: boolean = V.length(given.normal) > 0;
    const source: AutoMoviePhysicsImpact.ITouch = lies ? given : directTouch(given, bodies);
    if (!lies)
      told.push(tellImpact(
        "range", index, "A direction from one side of a touch to the other",
        `Touch ${index} has a normal without a length. ${source.response || !given.response ? "It is taken along the line between the centres of both sides." : "No line between both sides tells it either, so the pair passes."}`,
        "Give the normal of the two features that touch.",
      ));
    const { friction, sliding }: Partial<AutoMoviePhysicsImpact.IResponse> = source.response ?? {};
    if (friction !== undefined && sliding !== undefined && sliding > friction)
      told.push(tellImpact(
        "conflict", [friction, sliding], "A friction in motion that is not above that at rest",
        `Touch ${index} has a friction of ${friction} at rest and of ${sliding} in motion, so it would let go and hold in turns. ${friction} counts for both.`,
        "Give the friction in motion a number that is at most that at rest.",
      ));
    return { source, row: 3 * index, axes: spanTouch(source.normal) };
  });

  const prepared: readonly (IImpactBody | null)[] = bodies.map((
    body,
    index,
  ) => {
    const met = (
      { body: one, answers }: AutoMoviePhysicsImpact.ISide,
    ): boolean => one === index && answers;
    const asked: boolean = pushes.some(({ on }) => met(on))
      || [...props.touches.filter(({ response }) => response), ...joins].some((
        { a, b },
      ) => met(a) || met(b));
    const moves: boolean = body.root === "answers" || body.freedoms.some((
      { state },
    ) => state !== "stiff");
    return asked && moves ? prepareImpactBody(body, index, origin, told) : null;
  });

  const strike: IImpactTouch | null = wanted && (touches[wanted.touch] ?? null);
  const struck: IImpactBody | null = strike &&
    (prepared[strike.source.b.body] ??
    null);
  if (wanted && !(
    strike && struck?.movements.length === 6 && struck.source.root === "answers" && strike.source.response
    && strike.source.b.answers && strike.source.a.body !== strike.source.b.body
  ))
    return dropWish(tellImpact(
      "unsupported", wanted.touch, "A struck body that moves freely and as one",
      `Touch ${wanted.touch} cannot give a departure: its side b is led, has joints that give way, goes on as it was, or is passed through. The wish is left out.`,
      "Ask for the departure of a loose body without free joints, or state the speeds of both sides.",
    ));

  const [rows, free] = writeImpactRows(
    { ...props, touches: touches.map(({ source }) => source) },
    prepared,
    touches,
    origin,
    strike ? strike.source.a.body : -1,
    strike,
  );
  const whole: IImpactSystem = composeImpactSystem(rows);
  let work: number = pushBodies(props, prepared, whole, origin);
  const goals: Float64Array = Float64Array.from(
    joins.flatMap(({ speeds }) => [...speeds]),
  );
  const statements: readonly number[] = joins.flatMap(({ statement, speeds }) =>
    Array.from(speeds, () => statement),
  );
  let projected: IProjectedJoins = projectJoins(whole, free, goals);
  while (projected.conflict) {
    const { row, by, rest } = projected.conflict;
    // Each pass drops one row, so it ends.
    const dropped: number = Math.max(row, by);
    const [own, against]: readonly [number, number] = [
      statements[dropped],
      by < 0 ? -1 : statements[Math.min(row, by)],
    ];
    told.push(tellImpact(
      "conflict", [own, against], "Held directions that can all hold at once",
      `Statement ${own} holds a direction at a speed that ${by < 0 ? "nothing here can give it" : `statement ${against} rules out`}. Both lie ${rest[0].toPrecision(4)} apart in that direction, and the hold of statement ${own} is left out there.`,
      "Leave this direction to one of the statements, or give both the same speed.",
    ));
    dropJoin(rows, whole, goals, dropped);
    projected = projectJoins(whole, free, goals);
  }
  const { system, given, answer } = projected;
  const contacts: readonly IImpactContact[] = prepareContacts(
    whole,
    system,
    touches,
    strike ? strike.row : -1,
    told,
  );

  let needed: Vector | null = null;
  let missed: boolean = false;
  if (wanted && strike && struck) {
    const contact: IImpactContact | undefined = contacts.find(
      ({ row }) => row === strike.row,
    );
    if (!contact)
      return dropWish(tellImpact(
        "conflict", wanted.touch, "A struck body that its joins let go",
        `What holds the struck body leaves it no way along the normal of touch ${wanted.touch}. The wish is left out.`,
        "End the hold at the second of the touch, or ask for no departure.",
      ));
    const before: number = told.length;
    const arrival: readonly [number, number, number] | null = invertTouch(
      wanted,
      struck,
      contact,
      strike.axes,
      strike.source.point,
      origin,
      told,
    );
    if (!arrival) return dropWish(null);
    missed = told.length > before;
    needed = V.create();
    for (const [at, speed] of arrival.entries()) {
      const row: number = strike.row + at;
      const own: number = system.speeds[row] - speed;
      needed = V.addScaled(needed, strike.axes[at], own);
      system.speeds[row] = speed;
      system.scales[row] = Math.max(system.scales[row], Math.abs(own));
      rows[row] =
        rows[row].map((side) => (side.body === strike.source.a.body ? { ...side, speed: -own } : side));
    }
  }

  const before: Float64Array = system.speeds.slice();
  const labels: readonly number[] = Sets.labelDisjointSet(
    bodies.length,
    rows.flatMap((sides): (readonly [number, number])[] => {
      const [first, second] = sides.filter(({ body }) => prepared[body]);
      return first && second ? [[first.body, second.body]] : [];
    }),
  );
  const amounts: Float64Array = new Float64Array(rows.length);
  for (const label of new Set(labels)) {
    const group: readonly IImpactContact[] = contacts.filter(({ row }) =>
      rows[row].some(({ body }) => prepared[body] && labels[body] === label),
    );
    const rest: number = group.length
      ? resolveRounds(system, group, amounts)
      : 0;
    if (rest > 0)
      told.push(tellImpact(
        "undecided", rest, "Touches that part, or stay together",
        `The touches of the bodies around body ${label} still approach each other with ${rest.toPrecision(4)} of the speeds there after the last round. They go on with the speeds of that round.`,
        "Give one of the bodies between them no rebound, or join those that move as one.",
      ));
  }
  for (const [held, push] of given.entries()) {
    amounts[free + held] = push;
    for (let row: number = 0; row < free; ++row)
      amounts[free +
      held] -= answer[held * free +
      row] * amounts[row];
  }
  for (const [row, amount] of amounts.entries())
    work +=
    pushImpactRow(prepared, rows[row], amount);

  const loosened: number = findLoosenedJoin(whole, goals, amounts);
  if (loosened >= 0)
    told.push(tellImpact(
      "conflict", statements[loosened], "A join that both sides can keep",
      `Statement ${statements[loosened]} holds two sides of which one answers only the join and the other only a touch, so the touch moves one against the other.`,
      "Let the sides of the join answer the same touches, or let it go at this second.",
    ));
  // A departure that no push gives is told already.
  const departure: IFinding | null = wanted && strike && struck && needed && !missed
    ? checkDeparture(wanted, struck, needed, strike.source.point, origin)
    : null;
  if (departure) told.push(departure);

  const energy: number = prepared.reduce(
    (sum, one) => sum + (one ? one.push.reduce((part, push, at) => part + push * one.change[at], 0) : 0),
    0,
  );
  let begin: number = free;
  return answerWith(
    {
      bodies: bodies.map((body, index) =>
        readImpactAfter(body, prepared[index], origin),
      ),
      touches: touches.map((touch) =>
        readImpactTouch(
          touch,
          system,
          -before[touch.row],
          contacts.find(({ row }) => row === touch.row)?.normal ?? 0,
          amounts,
        ),
      ),
      joins: joins.map(({ speeds }) => {
        const own: Float64Array = amounts.slice(begin, begin + speeds.length);
        begin += speeds.length;
        return own;
      }),
      lost: 0 - (work + energy / 2),
      needed,
    },
    told,
  );
}
