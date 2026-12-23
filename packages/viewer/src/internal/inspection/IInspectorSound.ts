/** The sound of one mounted subject, which moves the playhead with it. */
export interface IInspectorSound {
  /** Turn the sound on or off, also while playing. */
  turn(on: boolean): void;

  /**
   * Move the playhead by the wall time since the last frame, or by what was
   * heard since then while the subject sounds.
   */
  advance(wallSeconds: number): void;

  /** Stop the sound and release its device. */
  dispose(): void;
}
