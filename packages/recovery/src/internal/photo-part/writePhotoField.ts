/** Copy a document with one value replaced. Untouched groups stay shared. */
export function writePhotoField<Document>(
  document: Document,
  path: string,
  value: number,
): Document {
  function write(node: unknown, keys: readonly string[]): unknown {
    const [key, ...rest] = keys;
    if (key === undefined) return value;
    const child: unknown = node !== null && typeof node === "object" && Object.hasOwn(node, key)
      ? Reflect.get(node, key)
      : undefined;
    return { ...(node as object | undefined), [key]: write(child, rest) };
  }
  return write(document, path.split(".")) as Document;
}
