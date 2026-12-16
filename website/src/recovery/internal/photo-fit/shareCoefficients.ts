import { Singleton } from "tstl";

/** Keep one promise per model. A failed read leaves the next caller free to retry. */
export function shareCoefficients<T>(initialize: () => Promise<T>): () => Promise<T> {
  let coefficients = new Singleton(load);
  return () => coefficients.get();

  async function load(): Promise<T> {
    try {
      return await initialize();
    } catch (error) {
      coefficients = new Singleton(load);
      throw error;
    }
  }
}
