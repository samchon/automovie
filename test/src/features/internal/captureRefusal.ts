/**
 * Call a task once and catch the refusal it throws synchronously, so a case
 * can assert the refusal's typed fields (kind, axis, value, act) rather than
 * its message.
 *
 * Only an instance of the given class is caught; any other thrown value is a
 * defect of the task, not the refusal under test, and is rethrown so the case
 * fails with it. A normal return, including a returned Promise, gives `null`.
 *
 * @param type The refusal class, such as `AutoMovieMotionHumanRefusal` or
 *   `AutoMovieArchetypeRefusal`.
 * @param task The call that should refuse.
 * @returns The caught refusal, or `null` when the task returned.
 */
export function captureRefusal<Refusal extends Error>(
  type: abstract new (...args: never[]) => Refusal,
  task: () => unknown,
): Refusal | null {
  try {
    task();
  } catch (error: unknown) {
    if (error instanceof type) return error;
    throw error;
  }
  return null;
}
