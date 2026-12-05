/**
 * Bind a fixed provider on first demand.
 *
 *   An unsuccessful binding leaves the provider available to a later demand
 *   after the performance has advanced.
 *
 * @param prepare The provider.
 * @returns The bound provider.
 */
export function prepareFirstHumanBinding<Reader>(
  prepare: () => Reader,
): () => Reader {
  let bound: { reader: Reader } | undefined;
  return (): Reader => (bound ??= { reader: prepare() }).reader;
}
