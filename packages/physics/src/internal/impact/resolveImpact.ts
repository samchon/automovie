import { AutoMovieGeometryDisjointSetOperations as Sets, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieStagingResult, IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { AutoMoviePhysicsImpact } from "../../services/AutoMoviePhysicsImpact";
import type { IImpactBody } from "./IImpactBody";
import type { IImpactContact } from "./IImpactContact";
import type { IImpactSystem } from "./IImpactSystem";
import type { IImpactTouch } from "./IImpactTouch";
import type { IProjectedJoins } from "./IProjectedJoins";
import { composeImpactSystem } from "./composeImpactSystem";
import { findLoosenedJoin } from "./findLoosenedJoin";
import { invertTouch } from "./invertTouch";
import { prepareContacts } from "./prepareContacts";
import { prepareImpactBody } from "./prepareImpactBody";
import { projectJoins } from "./projectJoins";
import { pushBodies } from "./pushBodies";
import { pushImpactRow } from "./pushImpactRow";
import { readImpactAfter } from "./readImpactAfter";
import { readImpactTouch } from "./readImpactTouch";
import { refuseDeparture } from "./refuseDeparture";
import { refuseImpact } from "./refuseImpact";
import { resolveRounds } from "./resolveRounds";
import { spanTouch } from "./spanTouch";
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
 * @reference RBDL 7dfbd4b1e8ce (zlib), src/Constraints.cc, `ComputeConstraintImpulsesDirect`:
 *   impulses and speeds from one symmetric system, method only; https://github.com/rbdl/rbdl
 */
export function resolveImpact(props: AutoMoviePhysicsImpact.IProps): IAutoMovieStagingResult<AutoMoviePhysicsImpact.IImpact> {
  const { bodies, joins, pushes, wanted } = props;
  const places: readonly Vector[] = [...props.touches, ...joins, ...pushes].map(({ point }) => point);
  const origin: Vector = places.length ? V.mean(places) : V.create();
  const shapeless: number = props.touches.findIndex(({ normal }) => !(V.length(normal) > 0));
  if (shapeless >= 0)
    return refuseImpact(
      "range", shapeless, "A direction from one side of a touch to the other",
      `Touch ${shapeless} has a normal without a length.`, "Give the normal of the two features that touch.",
    );
  const touches: readonly IImpactTouch[] = props.touches.map((source, index) => ({
    source, row: 3 * index, axes: spanTouch(source.normal),
  }));

  const prepared: (IImpactBody | null)[] = [];
  for (const [index, body] of bodies.entries()) {
    const met = ({ body: one, answers }: AutoMoviePhysicsImpact.ISide): boolean => one === index && answers;
    const asked: boolean = pushes.some(({ on }) => met(on))
      || [...props.touches.filter(({ response }) => response), ...joins].some(({ a, b }) => met(a) || met(b));
    const moves: boolean = body.root === "answers" || body.freedoms.some(({ state }) => state !== "stiff");
    if (!asked || !moves) {
      prepared.push(null);
      continue;
    }
    const one: IAutoMovieStagingResult<IImpactBody> = prepareImpactBody(body, index, origin);
    if (!one.success) return one;
    prepared.push(one.value);
  }

  const strike: IImpactTouch | null = wanted && touches[wanted.touch];
  const struck: IImpactBody | null = strike && (prepared[strike.source.b.body] ?? null);
  if (strike && !(
    struck?.movements.length === 6 && struck.source.root === "answers" && strike.source.response
    && strike.source.b.answers && strike.source.a.body !== strike.source.b.body
  ))
    return refuseImpact(
      "unsupported", wanted?.touch ?? null, "A struck body that moves freely and as one",
      `Touch ${wanted?.touch} cannot give a departure: its side b is led, has joints that give way, goes on as it was, or is passed through.`,
      "Ask for the departure of a loose body without free joints, or state the speeds of both sides.",
    );

  const [rows, free] = writeImpactRows(props, prepared, touches, origin, strike ? strike.source.a.body : -1, strike);
  const whole: IImpactSystem = composeImpactSystem(rows);
  let work: number = pushBodies(props, prepared, whole, origin);
  const goals: Float64Array = Float64Array.from(joins.flatMap(({ speeds }) => [...speeds]));
  const statements: readonly number[] = joins.flatMap(({ statement, speeds }) => Array.from(speeds, () => statement));
  const { system, given, answer, conflict }: IProjectedJoins = projectJoins(whole, free, goals);
  if (conflict) {
    const own: number = statements[conflict.row];
    const against: number = conflict.by < 0 ? -1 : statements[conflict.by];
    return refuseImpact(
      "conflict", [own, against], "Held directions that can all hold at once",
      `Statement ${own} holds a direction at a speed that ${conflict.by < 0 ? "nothing here can give it" : `statement ${against} rules out`}. It lacks ${conflict.rest[0].toPrecision(4)} in that direction.`,
      "Leave this direction to one of the statements, or give both the same speed.",
    );
  }
  const found: IAutoMovieStagingResult<IImpactContact[]> = prepareContacts(whole, system, touches);
  if (!found.success) return found;
  const contacts: readonly IImpactContact[] = found.value;

  let needed: Vector | null = null;
  if (wanted && strike && struck) {
    const contact: IImpactContact | undefined = contacts.find(({ row }) => row === strike.row);
    if (!contact)
      return refuseImpact(
        "conflict", wanted.touch, "A struck body that its joins let go",
        `What holds the struck body leaves it no way along the normal of touch ${wanted.touch}.`,
        "End the hold at the second of the touch, or ask for no departure.",
      );
    const arrival: IAutoMovieStagingResult<[number, number, number]> = invertTouch(
      wanted, struck, contact, strike.axes, strike.source.point, origin,
    );
    if (!arrival.success) return arrival;
    needed = V.create();
    for (const [at, speed] of arrival.value.entries()) {
      const row: number = strike.row + at;
      const own: number = system.speeds[row] - speed;
      needed = V.addScaled(needed, strike.axes[at], own);
      system.speeds[row] = speed;
      system.scales[row] = Math.max(system.scales[row], Math.abs(own));
      rows[row] = rows[row].map((side) => (side.body === strike.source.a.body ? { ...side, speed: -own } : side));
    }
  }

  const before: Float64Array = system.speeds.slice();
  const labels: readonly number[] = Sets.labelDisjointSet(bodies.length, rows.flatMap((sides): (readonly [number, number])[] => {
    const [first, second] = sides.filter(({ body }) => prepared[body]);
    return first && second ? [[first.body, second.body]] : [];
  }));
  const amounts: Float64Array = new Float64Array(rows.length);
  for (const label of new Set(labels)) {
    const group: readonly IImpactContact[] = contacts.filter(({ row }) =>
      rows[row].some(({ body }) => prepared[body] && labels[body] === label));
    const rest: number = group.length ? resolveRounds(system, group, amounts) : 0;
    if (rest > 0)
      return refuseImpact(
        "undecided", rest, "Touches that part, or stay together",
        `The touches of the bodies around body ${label} still approach each other with ${rest.toPrecision(4)} of the speeds there after the last round.`,
        "Give one of the bodies between them no rebound, or join those that move as one.",
      );
  }
  for (const [held, push] of given.entries()) {
    amounts[free + held] = push;
    for (let row: number = 0; row < free; ++row) amounts[free + held] -= answer[held * free + row] * amounts[row];
  }
  for (const [row, amount] of amounts.entries()) work += pushImpactRow(prepared, rows[row], amount);

  const loosened: number = findLoosenedJoin(whole, goals, amounts);
  if (loosened >= 0)
    return refuseImpact(
      "conflict", statements[loosened], "A join that both sides can keep",
      `Statement ${statements[loosened]} holds two sides of which one answers only the join and the other only a touch.`,
      "Let the sides of the join answer the same touches, or let it go at this second.",
    );
  const missed = wanted && strike && struck && needed
    ? refuseDeparture(wanted, struck, needed, strike.source.point, origin)
    : null;
  if (missed) return missed;

  const energy: number = prepared.reduce(
    (sum, one) => sum + (one ? one.push.reduce((part, push, at) => part + push * one.change[at], 0) : 0), 0,
  );
  let begin: number = free;
  return {
    success: true,
    value: {
      bodies: bodies.map((body, index) => readImpactAfter(body, prepared[index], origin)),
      touches: touches.map((touch) => readImpactTouch(
        touch, system, -before[touch.row], contacts.find(({ row }) => row === touch.row)?.normal ?? 0, amounts,
      )),
      joins: joins.map(({ speeds }) => {
        const own: Float64Array = amounts.slice(begin, begin + speeds.length);
        begin += speeds.length;
        return own;
      }),
      lost: 0 - (work + energy / 2),
      needed,
    },
  };
}
