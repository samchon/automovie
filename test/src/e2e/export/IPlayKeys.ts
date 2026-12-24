/** Where the delivered file keeps the frames and the seconds of a play. */
export interface IPlayKeys {
  /** Seconds at which every track must have a key. */
  readonly times: number[];

  /** How many tracks the clip has. */
  readonly tracks: number;

  /** JSON pointer of the node of each frame, such as `/nodes/3`. */
  readonly pointers: string[];
}
