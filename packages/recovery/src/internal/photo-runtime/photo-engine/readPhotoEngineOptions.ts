/**
 * Read the options of an engine against the ones it knows.
 *
 * @param options What the model set states.
 * @param known Every option of the engine with the value used when absent.
 * @returns The options, complete.
 * @throws {Error} When an option is unknown or of another kind.
 */
export function readPhotoEngineOptions<
  T extends Record<string, string | number | boolean>,
>(options: Readonly<Record<string, unknown>>, known: T): T {
  const read: Record<string, unknown> = { ...known };
  for (const [name, value] of Object.entries(options)) {
    if (!Object.hasOwn(known, name))
      throw new Error(
        `The engine has no option ${name}; it knows ${Object.keys(known).join(", ") || "none"}`,
      );
    if (typeof value !== typeof known[name])
      throw new Error(`The engine's option ${name} is a ${typeof known[name]}`);
    read[name] = value;
  }
  return read as T;
}
