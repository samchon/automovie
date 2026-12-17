/** Keep one promise per model. A failed read leaves the next caller free to retry. */
export function shareCoefficients<T>(
  initialize: () => Promise<T>,
): () => Promise<T> {
  let pending: Promise<T> | undefined;
  return (): Promise<T> => {
    pending ??= initialize().catch((error: unknown): never => {
      pending = undefined;
      throw error;
    });
    return pending;
  };
}
