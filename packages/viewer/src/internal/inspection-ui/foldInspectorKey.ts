/** Fold a single character for both command registration and dispatch. */
export function foldInspectorKey(key: string): string {
  return key.length === 1 ? key.toLowerCase() : key;
}
