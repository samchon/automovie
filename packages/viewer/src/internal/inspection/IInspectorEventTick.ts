/** One tick of the time slider, for an event or for several too close to tell apart. */
export interface IInspectorEventTick {
  /** The first event's second, where the tick stands and what it seeks to. */
  seconds: number;

  /** Each event's label, where it was declared and its exact second, in order. */
  labels: string[];
}
