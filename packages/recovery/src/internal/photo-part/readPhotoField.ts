/** Read a value by its dotted path, or `undefined` where the path ends early. */
export function readPhotoField(document: unknown, path: string): unknown {
  let current: unknown = document;
  for (const key of path.split(".")) {
    if (
      current === null ||
      typeof current !== "object" ||
      !Object.hasOwn(current, key)
    )
      return undefined;
    current = Reflect.get(current, key);
  }
  return current;
}
