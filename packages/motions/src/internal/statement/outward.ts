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
 * What holds no name that points out of the data is handed back itself and not copied.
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
    return each(list, (statement) => walkStatement(statement, scopes));
  }
}

function walk(data: unknown, scopes: readonly ReadonlySet<string>[]): unknown {
  if (Array.isArray(data))
    return each(data, (one: unknown): unknown => walk(one, scopes));
  if (typeof data !== "object" || data === null || ArrayBuffer.isView(data))
    return data;
  const record = data as Readonly<Record<string, unknown>>;
  // A numeric sum contains only authored quantities and their scales. A rig coupling has a range.
  if (record.type === "sum" && "terms" in record && !("range" in
    record))
    return data;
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
  const name: "id" | "statement" | "relation" | null = nameField(record);
  return walkFields(record, scopes, {
    ...(name === null ? {} : { [name]: outer(record[name] as string, scopes, record.pass !== undefined) }),
    ...(record.type === "base" && Array.isArray(record.without) ? { without: outers(record.without, scopes) } : {}),
  });
}

function walkStatement(
  statement: IAutoMovieStagingStatement,
  scopes: readonly ReadonlySet<string>[],
): IAutoMovieStagingStatement {
  switch (statement.type) {
    case "group": {
      const ids: ReadonlySet<string> = idsOf(statement.statements);
      const { tracks }: typeof statement = statement;
      if (tracks === undefined) return walkFields(statement, [ids, ...scopes]);
      // Track names are local and their tables are data, even when a shape is named "statements".
      return walkFields(statement, [new Set([...ids, tracks.end]), ...scopes], {
        tracks,
      });
    }
    case "cycle": {
      const { members } = statement;
      const own: ReadonlySet<string> = idsOf(
        members.flatMap(
          (member): readonly IAutoMovieStagingStatement[] => member.statements,
        ),
      );
      return walkFields(statement, scopes, {
        members: walk(members, [own, ...scopes]),
      });
    }
    case "choice":
      return walkFields(statement, scopes, {
        groups: each(statement.groups, (group) =>
          walkFields(group, scopes, {
            statements: outward.statements(group.statements, [
              idsOf(group.statements),
              ...scopes,
            ]),
          }),
        ),
      });
    case "manner":
      return walkFields(
        statement,
        scopes,
        statement.of === undefined ? {} : { of: outers(statement.of, scopes) },
      );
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

/** @param own What stands in the fields that are not read as the others are. */
function walkFields<T extends object>(
  record: T,
  scopes: readonly ReadonlySet<string>[],
  own: Readonly<Record<string, unknown>> = {},
): T {
  const changed = Object.entries(record).flatMap(
    ([key, value]: [string, unknown]): readonly [string, unknown][] => {
      const inner: unknown = Object.hasOwn(own, key)
        ? own[key]
        : key === "statements"
          ? outward.statements(
              value as readonly IAutoMovieStagingStatement[],
              scopes,
            )
          : walk(value, scopes);
      return inner === value ? [] : [[key, inner]];
    },
  );
  return changed.length === 0
    ? record
    : { ...record, ...Object.fromEntries(changed) };
}

/** The list with each member changed, or the list itself where none is. */
function each<T>(list: readonly T[], change: (one: T) => T): readonly T[] {
  let changed: T[] | undefined;
  for (let index: number = 0; index < list.length; ++index) {
    const one = list[index]!;
    const next = change(one);
    if (next !== one) {
      changed ??= list.slice();
      changed[index] = next;
    }
  }
  return changed ?? list;
}

function outers(
  names: readonly string[],
  scopes: readonly ReadonlySet<string>[],
): readonly string[] {
  return each(names, (name) => outer(name, scopes));
}

/** The field of a term that names a moment or a statement. */
function nameField(
  { type, relation }: Readonly<Record<string, unknown>>,
): "id" | "statement" | "relation" | null {
  if (type === "instant") return "id";
  if (type === "edge" || type === "active") return "statement";
  return type === "load" || type === "slip" || (type === "direction" && typeof relation === "string")
    ? "relation"
    : null;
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
