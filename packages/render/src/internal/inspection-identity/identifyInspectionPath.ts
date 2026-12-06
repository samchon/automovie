/**
 * The identity path of an inspection path that carries no object of its own,
 * such as a mark's path, which extends the path of the object it belongs to.
 *
 * The longest leading run of names that `aliasOf` knows is replaced by its
 * identity path, and the names after it are kept, so `Armchair/seat/edge/3`
 * reads `chair/seat/edge/3` when the model `chair` is named `Armchair`. A path
 * no alias leads is its own identity path.
 */
export function identifyInspectionPath(
  path: string,
  aliasOf: (path: string) => string | undefined,
): string {
  const names: string[] = path.split("/");
  for (let count: number = names.length; count > 0; count--) {
    const identity: string | undefined = aliasOf(
      names.slice(0, count).join("/"),
    );
    if (identity !== undefined)
      return [identity, ...names.slice(count)].join("/");
  }
  return path;
}
