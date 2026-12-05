/**
 * Attempt one synchronous restoration once. Later calls preserve its original
 * failure instead of reporting success or retrying a partially released
 * resource; reentrant calls do not start a second attempt.
 */
export function restoreSceneRenderModeOnce(fn: () => void): () => void {
  let done: boolean = false;
  let failure: IRestoreRenderModeOnceFailure | undefined;
  return (): void => {
    if (done) {
      if (failure !== undefined) throw failure.error;
      return;
    }
    done = true;
    try {
      fn();
    } catch (error) {
      failure = { error };
      throw error;
    }
  };
}

interface IRestoreRenderModeOnceFailure {
  error: unknown;
}
