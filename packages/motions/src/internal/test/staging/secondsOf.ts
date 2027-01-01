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
  return (moment) => {
    const state: ISolveState = { values: new Map(), active: new Map(), changed: false, cyclic: false, visited: new Map(), passes: new Map() };
    const reference = typeof moment === "string" ? { type: "instant" as const, id: label === undefined ? moment : `@${label}/${moment}` } : moment;
    let value: number = locate(reference, scopes, state);
    // A cycle of bounds is relaxed in the scope where it occurs until every
    // member agrees; nothing is published until the whole cycle has settled.
    // A simple dependency path visits each distinct instant at most once. Further
    // improvements need a positive cycle or a recursive interpolation, neither of
    // which can be read by propagating declared lower bounds.
    let round = 0;
    while (state.cyclic && state.changed) {
      const count = [...state.values.values()].reduce((sum, row) => sum + row.size, 0);
      if (++round > count) assert.fail("instant bounds did not settle by simple paths");
      state.changed = false;
      state.cyclic = false;
      state.visited.clear();
      value = locate(reference, scopes, state);
    }
    assert.ok(Number.isFinite(value), "instant has no finite bound");
    for (const values of state.values.values())
      for (const second of values.values()) assert.ok(Number.isFinite(second), "instant has no finite bound");
    for (const [member, entries] of state.passes)
      for (const [pass, scope] of entries) member.passes.set(pass, scope);
    for (const [scope, values] of state.values)
      for (const [one, second] of values) scope.times.set(one, second);
    return value;
  };
}

/** A statement can be shared by different groups and passes. Its bounds resolve in the owning scope. */
interface IScope {
  readonly label: string | undefined;
  readonly names: ReadonlyMap<string, IAutoMovieStagingStatement>;
  readonly children: Map<IAutoMovieStagingGroup, IScope>;
  readonly times: Map<IAutoMovieStagingInstant, number>;
  readonly repeated: Map<string, { readonly moment: IAutoMovieStagingInstant; readonly member: IMember }>;
  readonly now: IPass | undefined;
}

/** Provisional values of one query, kept apart from the committed times until the query settles. */
interface ISolveState {
  readonly values: Map<IScope, Map<IAutoMovieStagingInstant, number>>;
  readonly visited: Map<IScope, Set<IAutoMovieStagingInstant>>;
  readonly passes: Map<IMember, Map<number, IScope>>;
  readonly active: Map<IScope, Set<IAutoMovieStagingInstant>>;
  changed: boolean;
  cyclic: boolean;
}

interface IMember {
  readonly cycle: IAutoMovieStagingCycle;
  readonly source: IAutoMovieStagingCycle.IMember;
  readonly passes: Map<number, IScope>;
}

function scopeOf({ label, statements }: IAutoMovieStagingGroup, now?: IPass): IScope {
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
  return { label, now, names, repeated, times: new Map(), children: new Map() };
}

function child(parent: IScope, group: IAutoMovieStagingGroup): IScope {
  const found = parent.children.get(group);
  if (found) return found;
  const scope = scopeOf(group, parent.now);
  parent.children.set(group, scope);
  return scope;
}

function locate(reference: IAutoMovieInstantReference, scopes: readonly IScope[], state: ISolveState): number {
  switch (reference.type) {
    case "between": {
      const { from, to, share, of = 1 } = reference;
      const begin = locate(from, scopes, state);
      const end = locate(to, scopes, state);
      const weight: number = numberOf(share);
      const whole: number = numberOf(of);
      if (!Number.isFinite(whole) || !Number.isFinite(weight) || !(whole > 0) || weight < 0 || (weight > whole && !reference.passed)) assert.fail("a between clock needs a share between 0 and its whole");
      assert.ok((Number.isFinite(begin) || begin === -Infinity) && (Number.isFinite(end) || end === -Infinity),
        "a between clock has no finite endpoint");
      if (weight === 0) return begin;
      if (weight === whole) return end;
      if (begin === -Infinity || end === -Infinity) return -Infinity;
      const result = begin + ((end - begin) * weight) / whole;
      assert.ok(Number.isFinite(result), "nonfinite interpolation");
      if (weight <= whole) return result;
      const pass = scopes[0]!.now;
      assert.ok(pass && reference.passed, "an extended share needs its enclosing cycle");
      if (reference.passed !== "cycle") {
        const finish = locate(reference.passed, scopes, state);
        assert.equal(finish, pass.end, "the named pass end must close this pass");
      }
      assert.ok(pass.cycle.until.type === "passes");
      return Math.min(result, pass.end + (pass.cycle.until.count - pass.index - 1) * (pass.end - pass.begin));
    }
    case "edge": {
      const offset = numberOf(reference.offset ?? 0);
      assert.ok(Number.isFinite(offset), "nonfinite offset");
      const { statement, around } = find(reference.statement, scopes);
      if (statement.type === "base") {
        const { from, to } = statement.during;
        const bound = reference.side === "begin" ? from : to;
        assert.ok(bound, `no declared end of ${reference.statement}`);
        return locate(bound, around, state) + offset;
      }
      const { now } = scopes[0]!;
      if (statement === now?.cycle) return now[reference.side] + offset;
      assert.ok(statement.type === "cycle" && statement.until.type === "passes", `${reference.statement} is no cycle of passes`);
      const begin = locate(statement.from, around, state);
      const passes = statement.until.count + Math.max(...statement.members.map(({ phase }) => numberOf(phase)));
      return begin + (reference.side === "begin" ? 0 : passes * periodOf(statement)) + offset;
    }
    case "instant": {
      const offset = numberOf(reference.offset ?? 0);
      assert.ok(Number.isFinite(offset), "nonfinite offset");
      if (reference.pass !== undefined) return passed(reference.id, reference.pass, scopes, state) + offset;
      const { statement, around } = find(reference.id, scopes);
      assert.ok(statement.type === "instant", `${reference.id} is a ${statement.type}`);
      return (around.length === 1 && statement.id === "begin" ? 0 : earliest(statement, around, state)) + offset;
    }
  }
}

function earliest(moment: IAutoMovieStagingInstant, around: readonly IScope[], state: ISolveState): number {
  const scope = around[0]!;
  const committed = scope.times.get(moment);
  if (committed !== undefined) return committed;
  let working = state.values.get(scope);
  if (working === undefined) {
    working = new Map();
    state.values.set(scope, working);
  }
  let active = state.active.get(scope);
  if (active === undefined) {
    active = new Set();
    state.active.set(scope, active);
  }
  if (active.has(moment)) {
    state.cyclic = true;
    return working.get(moment) ?? -Infinity;
  }
  let visited = state.visited.get(scope);
  if (!visited) {
    visited = new Set();
    state.visited.set(scope, visited);
  }
  if (visited.has(moment)) return working.get(moment)!;
  active.add(moment);
  try {
    const { id, bounds = [] } = moment;
    assert.ok(bounds.length > 0, `${id} has no bound`);
    const second = Math.max(...bounds.map(({ after, least = 0, prefers = least }) => {
      const delay = numberOf(prefers);
      assert.ok(Number.isFinite(delay), "nonfinite bound");
      const value = locate(after, around, state) + delay;
      if (Number.isNaN(value) || value === Infinity) assert.fail(`instant ${id} has no finite bound`);
      return value;
    }));
    if (working.get(moment) !== second) {
      working.set(moment, second);
      state.changed = true;
    }
    visited.add(moment);
    return second;
  } finally {
    active.delete(moment);
  }
}

interface IPass {
  readonly index: number;
  readonly period: number;
  readonly cycle: IAutoMovieStagingCycle;
  readonly begin: number;
  readonly end: number;
}

function passed(id: string, pass: number, scopes: readonly IScope[], state: ISolveState): number {
  const { scopes: alike, path } = scopesOfName(id, scopes);
  const name = path[path.length - 1]!;
  const parent = path.length > 1 ? find(id.slice(0, id.lastIndexOf("/")), scopes) : undefined;
  if (parent !== undefined) assert.ok(parent.statement.type === "group", `no group before ${name} of ${id}`);
  const nested = parent?.statement.type === "group" ? [child(parent.around[0]!, parent.statement), ...parent.around] : undefined;
  for (const scope of nested === undefined ? alike : [nested[0]!]) {
    const entry = scope.repeated.get(name);
    if (!entry) continue;
    const { moment, member } = entry;
    const { cycle, source, passes } = member;
    assert.ok(cycle.until.type === "passes" && Number.isInteger(pass) && pass >= 0 && pass < cycle.until.count, "invalid pass");
    const around = nested ?? scopes.slice(scopes.indexOf(scope));
    let inner = passes.get(pass);
    if (!inner) {
      let pending = state.passes.get(member);
      if (!pending) {
        pending = new Map();
        state.passes.set(member, pending);
      }
      const prior = pending.get(pass);
      const period = prior?.now?.period ?? periodOf(cycle);
      const begin = locate(cycle.from, around, state) + (pass + numberOf(source.phase)) * period;
      if (begin === -Infinity) return -Infinity;
      assert.ok(Number.isFinite(begin) && Number.isFinite(begin + period), "nonfinite pass");
      if (prior?.now?.begin === begin) return earliest(moment, [prior, ...around], state);
      if (prior) {
        state.values.delete(prior);
        state.visited.delete(prior);
      }
      inner = scopeOf({
        type: "group", id: cycle.id, statements: source.statements,
        ...(cycle.label === undefined ? {} : { label: cycle.label }),
      }, { cycle, index: pass, period, begin, end: begin + period });
      pending.set(pass, inner);
    }
    return earliest(moment, [inner, ...around], state);
  }
  assert.fail(`no cycle has a moment ${id}`);
}

function periodOf({ period }: IAutoMovieStagingCycle): number {
  const seconds = numberOf(period.prefers ?? period.most);
  assert.ok(Number.isFinite(seconds) && seconds > 0, "invalid period");
  return seconds;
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
