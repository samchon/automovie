import type { IAutoMovieInstantReference, IAutoMovieStagingGroup, IAutoMovieStagingInstant, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";

import { numberOf } from "./numberOf";

/**
 * The second of each moment of a declared act, counted from its begin, as its own statements give
 * them: every wanted time is met, and nothing else moves a moment.
 *
 * @param within Path of the group of the act in which the moments are named. The act itself when absent.
 * @returns Reads the moment that a reference names there, or that has an id there.
 */
export function secondsOf(act: IAutoMovieStagingGroup, within?: string): (moment: string | IAutoMovieInstantReference) => number {
  const scopes = (within?.split("/") ?? []).reduce<readonly IAutoMovieStagingGroup[]>((around, id) => {
    const inner = around[0]!.statements.find((one) => one.id === id);
    assert.ok(inner?.type === "group", `no group ${id}`);
    return [inner, ...around];
  }, [act]);
  return (moment) => locate(typeof moment === "string" ? { type: "instant", id: moment } : moment, scopes, act);
}

/** @param scopes The groups around the reference, from the inside. */
function locate(reference: IAutoMovieInstantReference, scopes: readonly IAutoMovieStagingGroup[], act: IAutoMovieStagingGroup): number {
  switch (reference.type) {
    case "between": {
      const { from, to, share, of = 1 } = reference;
      const [begin, end] = [locate(from, scopes, act), locate(to, scopes, act)];
      return begin + ((end - begin) * numberOf(share)) / numberOf(of);
    }
    case "edge": {
      const { statement, around } = find(reference.statement, scopes);
      assert.ok(statement.type === "cycle" && statement.until.type === "passes", `${reference.statement} is no cycle of passes`);
      const begin: number = locate(statement.from, around, act);
      // It ends with the member that runs latest.
      const passes: number = statement.until.count + Math.max(...statement.members.map(({ phase }) => phase));
      return begin + (reference.side === "begin" ? 0 : passes * numberOf(statement.period.most)) + numberOf(reference.offset ?? 0);
    }
    case "instant": {
      const { statement, around } = find(reference.id, scopes);
      assert.ok(statement.type === "instant", `${reference.id} is a ${statement.type}`);
      return (around[0] === act && statement.id === "begin" ? 0 : earliest(statement, around, act)) + numberOf(reference.offset ?? 0);
    }
  }
}

/** The first second at which every bound of a moment holds, with the time that it wants. */
function earliest({ id, bounds = [] }: IAutoMovieStagingInstant, around: readonly IAutoMovieStagingGroup[], act: IAutoMovieStagingGroup): number {
  assert.ok(bounds.length > 0, `${id} has no bound`);
  return Math.max(...bounds.map(({ after, least = 0, prefers = least }) => locate(after, around, act) + numberOf(prefers)));
}

function find(id: string, scopes: readonly IAutoMovieStagingGroup[]): { readonly statement: IAutoMovieStagingStatement; readonly around: readonly IAutoMovieStagingGroup[] } {
  const steps: readonly string[] = id.split("/");
  const out: number = steps.findIndex((step) => step !== "..");
  let around: readonly IAutoMovieStagingGroup[] = scopes.slice(out);
  const [first, ...others] = steps.slice(out);
  // A name is that of the nearest scope that has it.
  around = around.slice(around.findIndex(({ statements }) => statements.some((one) => one.id === first)));
  let statement: IAutoMovieStagingStatement | undefined = around[0]?.statements.find((one) => one.id === first);
  for (const step of others) {
    assert.ok(statement?.type === "group", `no group before ${step} of ${id}`);
    around = [statement, ...around];
    statement = statement.statements.find((one) => one.id === step);
  }
  assert.ok(statement !== undefined && scopes.length > 0, `no ${id}`);
  return { statement, around };
}
