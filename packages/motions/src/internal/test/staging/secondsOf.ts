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
  const root = scopeOf(act);
  const scopes = (within?.split("/") ?? []).reduce<readonly IScope[]>((around, id) => {
    const inner = around[0]!.names.get(id);
    assert.ok(inner?.type === "group", `no group ${id}`);
    return [child(around[0]!, inner), ...around];
  }, [root]);
  const { label } = scopes[0]!;
  return (moment) => locate(typeof moment === "string" ? { type: "instant", id: label === undefined ? moment : `@${label}/${moment}` } : moment, scopes);
}

/** A statement can be shared by different groups and passes. Its bounds resolve in the owning scope. */
interface IScope {
  readonly label: string | undefined;
  readonly names: ReadonlyMap<string, IAutoMovieStagingStatement>;
  readonly children: Map<IAutoMovieStagingGroup, IScope>;
  readonly times: Map<IAutoMovieStagingInstant, number>;
  readonly repeated: Map<string, { readonly moment: IAutoMovieStagingInstant; readonly member: IMember }>;
  readonly now: IPass | undefined;
  readonly visiting: Set<IAutoMovieStagingInstant>;
}

interface IMember {
  readonly cycle: IAutoMovieStagingCycle;
  readonly source: IAutoMovieStagingCycle.IMember;
  readonly passes: Map<number, IScope>;
}

function scopeOf({ label, statements }: IAutoMovieStagingGroup, now?: IPass, visiting?: Set<IAutoMovieStagingInstant>): IScope {
  const repeated: IScope["repeated"] = new Map();
  const names = new Map<string, IAutoMovieStagingStatement>();
  for (const statement of statements) {
    names.set(statement.id, statement);
    if (statement.type !== "cycle") continue;
    for (const source of statement.members) {
      const member: IMember = { cycle: statement, source, passes: new Map() };
      for (const moment of source.statements)
        if (moment.type === "instant") repeated.set(moment.id, { moment, member });
    }
  }
  return { label, now, names, repeated, times: new Map(), children: new Map(), visiting: visiting ?? new Set() };
}

function child(parent: IScope, group: IAutoMovieStagingGroup): IScope {
  const found = parent.children.get(group);
  if (found) return found;
  const scope = scopeOf(group, parent.now, parent.visiting);
  parent.children.set(group, scope);
  return scope;
}

function locate(reference: IAutoMovieInstantReference, scopes: readonly IScope[]): number {
  switch (reference.type) {
    case "between": {
      const { from, to, share, of = 1 } = reference;
      const begin = locate(from, scopes);
      const end = locate(to, scopes);
      // A cycle without a finite lower bound resolves to the least fixed point below.
      if (!Number.isFinite(begin) || !Number.isFinite(end)) return Math.min(begin, end);
      return begin + ((end - begin) * numberOf(share)) / numberOf(of);
    }
    case "edge": {
      const offset = numberOf(reference.offset ?? 0);
      const { statement, around } = find(reference.statement, scopes);
      if (statement.type === "base") {
        const { from, to } = statement.during;
        const bound = reference.side === "begin" ? from : to;
        assert.ok(bound, `no declared end of ${reference.statement}`);
        return locate(bound, around) + offset;
      }
      const { now } = scopes[0]!;
      if (statement === now?.cycle) return now[reference.side] + offset;
      assert.ok(statement.type === "cycle" && statement.until.type === "passes", `${reference.statement} is no cycle of passes`);
      const begin = locate(statement.from, around);
      const passes = statement.until.count + Math.max(...statement.members.map(({ phase }) => numberOf(phase)));
      return begin + (reference.side === "begin" ? 0 : passes * periodOf(statement)) + offset;
    }
    case "instant": {
      const offset = numberOf(reference.offset ?? 0);
      if (reference.pass !== undefined) return passed(reference.id, reference.pass, scopes) + offset;
      const { statement, around } = find(reference.id, scopes);
      assert.ok(statement.type === "instant", `${reference.id} is a ${statement.type}`);
      return (around.length === 1 && statement.id === "begin" ? 0 : earliest(statement, around)) + offset;
    }
  }
}

function earliest(moment: IAutoMovieStagingInstant, around: readonly IScope[]): number {
  const { times, visiting } = around[0]!;
  const saved = times.get(moment);
  if (saved !== undefined) return saved;
  // A bound graph may name a passing pose between a beat and the next beat whose
  // duration counts from the first (such as a step back with a midpoint). The
  // least solution of the monotone max/between equations starts the in-progress
  // moment at minus infinity, so the cycle ends at the finite bounds it has.
  if (visiting.has(moment)) return -Infinity;
  visiting.add(moment);
  try {
    const { id, bounds = [] } = moment;
    assert.ok(bounds.length > 0, `${id} has no bound`);
    const second = Math.max(...bounds.map(({ after, least = 0, prefers = least }) => locate(after, around) + numberOf(prefers)));
    times.set(moment, second);
    return second;
  } finally {
    visiting.delete(moment);
  }
}

interface IPass {
  readonly cycle: IAutoMovieStagingCycle;
  readonly begin: number;
  readonly end: number;
}

function passed(id: string, pass: number, scopes: readonly IScope[]): number {
  const { scopes: alike, path } = scopesOfName(id, scopes);
  const name = path[path.length - 1]!;
  const parent = path.length > 1 ? find(id.slice(0, id.lastIndexOf("/")), scopes) : undefined;
  if (parent !== undefined) assert.ok(parent.statement.type === "group", `no group before ${name} of ${id}`);
  const nested = parent?.statement.type === "group" ? [child(parent.around[0]!, parent.statement), ...parent.around] : undefined;
  for (const scope of nested === undefined ? alike : [nested[0]!]) {
    const entry = scope.repeated.get(name);
    if (!entry) continue;
    const { moment, member: { cycle, source, passes } } = entry;
    const around = nested ?? scopes.slice(scopes.indexOf(scope));
    let inner = passes.get(pass);
    if (!inner) {
      const period = periodOf(cycle);
      const begin = locate(cycle.from, around) + (pass + numberOf(source.phase)) * period;
      inner = scopeOf({
        type: "group", id: cycle.id, statements: source.statements,
        ...(cycle.label === undefined ? {} : { label: cycle.label }),
      }, { cycle, begin, end: begin + period }, around[0]!.visiting);
      passes.set(pass, inner);
    }
    return earliest(moment, [inner, ...around]);
  }
  assert.fail(`no cycle has a moment ${id}`);
}

function periodOf({ period }: IAutoMovieStagingCycle): number {
  return numberOf(period.prefers ?? period.most);
}

function find(id: string, scopes: readonly IScope[]): { readonly statement: IAutoMovieStagingStatement; readonly around: readonly IScope[] } {
  const { scopes: alike, path: [first, ...others] } = scopesOfName(id, scopes);
  const own = alike.find(({ names }) => names.has(first!));
  assert.ok(own, `no ${id}`);
  let around = scopes.slice(scopes.indexOf(own));
  let statement = own.names.get(first!);
  for (const step of others) {
    assert.ok(statement?.type === "group", `no group before ${step} of ${id}`);
    around = [child(around[0]!, statement), ...around];
    statement = around[0]!.names.get(step);
  }
  assert.ok(statement, `no ${id}`);
  return { statement, around };
}
