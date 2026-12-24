/** One end of the channel between a page and a thread that solves skin keys. */
export interface IAutoMovieRenderSkinWorkerPort {
  /**
   * Send a message to the other end.
   *
   * @param moved The buffers of the message that the sender gives away.
   */
  post(message: unknown, moved: ArrayBuffer[]): void;

  /**
   * Receive every message of the other end.
   *
   * @param fail Called when the other end cannot run or stops by itself.
   */
  listen(
    receive: (message: unknown) => void,
    fail: (error: Error) => void,
  ): void;

  /** End the thread. */
  close(): void;
}
