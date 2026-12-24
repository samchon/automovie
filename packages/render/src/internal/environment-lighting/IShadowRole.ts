/** Whether one mesh casts and receives shadows. */
export interface IShadowRole {
  /** It casts. */
  readonly cast: boolean;

  /** It receives. */
  readonly receive: boolean;
}
