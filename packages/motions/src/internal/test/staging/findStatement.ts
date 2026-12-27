import type { IAutoMovieStagingGroup, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";

/**
 * The statement of a declared act at a path of ids, as of the stated type.
 *
 * @param path Ids from the group on, joined by `/`.
 */
export function findStatement<Type extends IAutoMovieStagingStatement["type"]>(
  group: IAutoMovieStagingGroup,
  path: string,
  type: Type,
): Extract<IAutoMovieStagingStatement, { type: Type }> {
  let current: IAutoMovieStagingStatement = group;
  for (const id of path.split("/")) {
    assert.ok(current.type === "group", `no group before ${id} of ${path}`);
    const next: IAutoMovieStagingStatement | undefined = current.statements.find((one) => one.id === id);
    assert.ok(next !== undefined, `no ${id} of ${path}`);
    current = next;
  }
  const typed = (one: IAutoMovieStagingStatement): one is Extract<IAutoMovieStagingStatement, { type: Type }> => one.type === type;
  assert.ok(typed(current), `${path} is a ${current.type}`);
  return current;
}
