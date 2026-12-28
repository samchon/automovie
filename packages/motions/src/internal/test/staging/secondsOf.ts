import type { IAutoMovieInstantReference, IAutoMovieStagingCycle, IAutoMovieStagingGroup, IAutoMovieStagingInstant, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";

import { numberOf } from "./numberOf";
import { scopesOfName } from "./scopesOfName";

/**
 * The second of each moment of a declared act, counted from its begin, as its own statements give
 * them: every wanted time is met, and nothing else moves a moment.
 *
 * @param within Path of the group of the act in which the moments are named. The act itself when absent.
 * @returns Reads the moment that a reference names there, or that has an id among the names of that group.
 */
export function secondsOf(act: IAutoMovieStagingGroup, within?: string): (moment: string | IAutoMovieInstantReference) => number {
  const scopes = (within?.split("/") ?? []).reduce<readonly IAutoMovieStagingGroup[]>((around, id) => {
    const inner = around[0]!.statements.find((one) => one.id === id);
    assert.ok(inner?.type === "group", `no group ${id}`);
    return [inner, ...around];
  }, [act]);
  const label: string | undefined = scopes[0]!.label;
  return (moment) => locate(typeof moment === "string" ? { type: "instant", id: label === undefined ? moment : `@${label}/${moment}` } : moment, scopes, act);
}

/**
 * @param scopes The groups around the reference, from the inside.
 * @param now The pass in which the reference stands, where it stands in one.
 */
function locate(reference: IAutoMovieInstantReference, scopes: readonly IAutoMovieStagingGroup[], act: IAutoMovieStagingGroup, now?: IPass): number {
  switch (reference.type) {
    case "between": {
      const { from, to, share, of = 1 } = reference;
      const [begin, end] = [locate(from, scopes, act, now), locate(to, scopes, act, now)];
      return begin + ((end - begin) * numberOf(share)) / numberOf(of);
    }
    case "edge": {
      const offset: number = numberOf(reference.offset ?? 0);
      const { statement, around } = find(reference.statement, scopes);
      if (statement === now?.cycle) return now[reference.side] + offset;
      assert.ok(statement.type === "cycle" && statement.until.type === "passes", `${reference.statement} is no cycle of passes`);
      const begin: number = locate(statement.from, around, act);
      // It ends with the member that runs latest.
      const passes: number = statement.until.count + Math.max(...statement.members.map(({ phase }) => phase));
      return begin + (reference.side === "begin" ? 0 : passes * periodOf(statement)) + offset;
    }
    case "instant": {
      if (reference.pass !== undefined) return passed(reference.id, reference.pass, scopes, act) + numberOf(reference.offset ?? 0);
      const { statement, around } = find(reference.id, scopes);
      assert.ok(statement.type === "instant", `${reference.id} is a ${statement.type}`);
      return (around[0] === act && statement.id === "begin" ? 0 : earliest(statement, around, act, now)) + numberOf(reference.offset ?? 0);
    }
  }
}

/** The first second at which every bound of a moment holds, with the time that it wants. */
function earliest({ id, bounds = [] }: IAutoMovieStagingInstant, around: readonly IAutoMovieStagingGroup[], act: IAutoMovieStagingGroup, now?: IPass): number {
  assert.ok(bounds.length > 0, `${id} has no bound`);
  return Math.max(...bounds.map(({ after, least = 0, prefers = least }) => locate(after, around, act, now) + numberOf(prefers)));
}

/** One pass of a cycle for one of its members, with the seconds between which it runs. */
interface IPass {
  readonly cycle: IAutoMovieStagingStatement;
  readonly begin: number;
  readonly end: number;
}

/** The second of a moment that a member of a cycle declares, in one pass counted from 0. */
function passed(id: string, pass: number, scopes: readonly IAutoMovieStagingGroup[], act: IAutoMovieStagingGroup): number {
  const { scopes: alike, path: [name] } = scopesOfName(id, scopes);
  for (const scope of alike)
    for (const cycle of scope.statements) {
      if (cycle.type !== "cycle") continue;
      for (const { phase, statements: own } of cycle.members) {
        const moment = own.find((one) => one.id === name);
        if (moment?.type !== "instant") continue;
        const around = scopes.slice(scopes.indexOf(scope));
        const begin: number = locate(cycle.from, around, act) + (pass + phase) * periodOf(cycle);
        // Its moments stand in a scope of their own, one further in than the cycle.
        const inner: IAutoMovieStagingGroup = { type: "group", id: cycle.id, statements: own, ...(cycle.label === undefined ? {} : { label: cycle.label }) };
        return earliest(moment, [inner, ...around], act, { cycle, begin, end: begin + periodOf(cycle) });
      }
    }
  assert.fail(`no cycle has a moment ${id}`);
}

/** Seconds of a pass, as long as wanted where that is stated. */
function periodOf({ period }: IAutoMovieStagingCycle): number {
  return numberOf(period.prefers ?? period.most);
}

function find(id: string, scopes: readonly IAutoMovieStagingGroup[]): { readonly statement: IAutoMovieStagingStatement; readonly around: readonly IAutoMovieStagingGroup[] } {
  const { scopes: alike, path: [first, ...others] } = scopesOfName(id, scopes);
  // A name is that of the nearest scope that has it.
  const own: IAutoMovieStagingGroup | undefined = alike.find(({ statements }) => statements.some((one) => one.id === first));
  let around: readonly IAutoMovieStagingGroup[] = own === undefined ? [] : scopes.slice(scopes.indexOf(own));
  let statement: IAutoMovieStagingStatement | undefined = own?.statements.find((one) => one.id === first);
  for (const step of others) {
    assert.ok(statement?.type === "group", `no group before ${step} of ${id}`);
    around = [statement, ...around];
    statement = statement.statements.find((one) => one.id === step);
  }
  assert.ok(statement !== undefined && scopes.length > 0, `no ${id}`);
  return { statement, around };
}
