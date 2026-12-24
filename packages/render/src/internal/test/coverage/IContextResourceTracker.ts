/** The objects that a WebGL2 context made and deleted while it was watched. */
export interface IContextResourceTracker {
  /** Objects made since the watch began. */
  created(): number;

  /** Objects made less objects deleted since the watch began, by kind. */
  live(): Readonly<Record<string, number>>;

  /** End the watch and give the context its own calls back. */
  stop(): void;
}
