import type { IAutoMovieStagingStatement } from "@automovie/interface";

import { idsOf } from "./idsOf";

/**
 * The same data, read from one scope further in.
 *
 * A group finds an id among its own statements first. What an author hands to a
 * builder names moments and statements outside the group that the builder writes, and
 * those names may be the same, such as `begin`. Each name that points out of the data
 * therefore gets `../`, which leaves one scope. A name of a statement that the data
 * holds itself stays as it is.
 *
 * Statements stand only in a list called `statements`. A list of them that is handed over
 * by itself goes to {@link outward.statements}, because a moment that states nothing but
 * its id looks like a name of one.
 *
 * @param scopes Ids of the scopes around the data that belong to it, from the inside.
 */
export function outward<T>(
  data: T,
  scopes: readonly ReadonlySet<string>[] = [],
): T {
  return walk(data, scopes) as T;
}
export namespace outward {
  /** The same for a list of statements. */
  export function statements(
    list: readonly IAutoMovieStagingStatement[],
    scopes: readonly ReadonlySet<string>[] = [],
  ): readonly IAutoMovieStagingStatement[] {
    return list.map((
      statement: IAutoMovieStagingStatement,
    ): IAutoMovieStagingStatement =>
      walkStatement(statement, scopes) as IAutoMovieStagingStatement);
  }
}

function walk(data: unknown, scopes: readonly ReadonlySet<string>[]): unknown {
  if (Array.isArray(data))
    return data.map((one: unknown): unknown => walk(one, scopes));
  if (typeof data !== "object" || data === null || ArrayBuffer.isView(data))
    return data;
  const record = data as Readonly<Record<string, unknown>>;
  if (
    record.type === "group" ||
    record.type === "cycle" ||
    record.type === "choice" ||
    record.type === "manner"
  )
    return walkStatement(
      record as unknown as IAutoMovieStagingStatement,
      scopes,
    );
  const inner: Record<string, unknown> = walkFields(record, scopes);
  const name: "id" | "statement" | "relation" | null = nameField(record);
  if (name !== null)
    inner[name] =
      outer(record[name] as string, scopes, record.pass !== undefined);
  if (record.type === "base" && Array.isArray(record.without))
    inner.without = record.without.map((
    id: string,
  ): string => outer(id, scopes));
  return inner;
}

function walkStatement(
  statement: IAutoMovieStagingStatement,
  scopes: readonly ReadonlySet<string>[],
): unknown {
  switch (statement.type) {
    case "group": {
      const ids: ReadonlySet<string> = idsOf(statement.statements);
      if (statement.tracks === undefined) return walkFields(statement, [ids, ...scopes]);
      // Track names are local and their tables are data, even when a shape is named "statements".
      const { tracks, ...rest }: typeof statement = statement;
      return { ...walkFields(rest, [new Set([...ids, tracks.end]), ...scopes]), tracks };
    }
    case "cycle": {
      const { members, ...rest } = statement;
      const own: ReadonlySet<string> = idsOf(
        members.flatMap(
          (member): readonly IAutoMovieStagingStatement[] => member.statements,
        ),
      );
      return {
        ...walkFields(rest, scopes),
        members: walk(members, [own, ...scopes]),
      };
    }
    case "choice": {
      const { groups, ...rest } = statement;
      return {
        ...walkFields(rest, scopes),
        groups: groups.map((group): unknown => ({
          ...group,
          ...(group.when === undefined ? {} : { when: walk(group.when, scopes) }),
          statements: outward.statements(group.statements, [
            idsOf(group.statements),
            ...scopes,
          ]),
        })),
      };
    }
    case "manner":
      return {
        ...walkFields(statement, scopes),
        ...(statement.of === undefined ? {} : { of: statement.of.map((
          id: string,
        ): string => outer(id, scopes)) }),
      };
    case "addition":
    case "base":
    case "condition":
    case "coupling":
    case "cut":
    case "goal":
    case "influence":
    case "instant":
    case "keys":
    case "lock":
    case "meeting":
    case "path":
    case "relation":
    case "release":
    case "replace":
    case "shape":
      return walkFields(statement, scopes);
  }
}

function walkFields(
  record: object,
  scopes: readonly ReadonlySet<string>[],
): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(record).map(
      ([key, value]: [string, unknown]): [string, unknown] => [
        key,
        key === "statements"
          ? outward.statements(value as readonly IAutoMovieStagingStatement[], scopes)
          : walk(value, scopes),
      ],
    ),
  );
}

/** The field of a term that names a moment or a statement. */
function nameField(
  { type, relation }: Readonly<Record<string, unknown>>,
): "id" | "statement" | "relation" | null {
  if (type === "instant") return "id";
  if (type === "edge" || type === "active") return "statement";
  return type === "load" || type === "slip" || (type === "direction" && typeof relation === "string") ? "relation" : null;
}

/** @param passed Whether the name is stated with a pass, so that it stands in a cycle of its scope. */
function outer(
  name: string,
  scopes: readonly ReadonlySet<string>[],
  passed: boolean = false,
): string {
  const steps: readonly string[] = name.split("/");
  const first: number = steps.findIndex(
    (step: string): boolean => step !== "..",
  );
  const step: string = steps[first] ?? "";
  const inside: boolean = scopes.slice(first).some(
    (ids: ReadonlySet<string>): boolean =>
      ids.has(passed ? idsOf.passed(step) : step),
  );
  return inside ? name : `../${name}`;
}
