/**
 * The jointed body a collected part belongs to.
 */
export interface ICollisionPartOwner {
  /**
   * The body root's entity path.
   */
  readonly body: string;
  /**
   * How far, metres, two of the body's parts may pass into each other and
   * still rest in contact.
   */
  readonly give: number;
  /**
   * The same between this part and another one of the body, by the other's
   * identity, where the pair has a depth of its own.
   */
  readonly depths: Map<string, number>;
}
