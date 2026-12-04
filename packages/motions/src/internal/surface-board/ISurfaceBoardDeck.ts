import type { IAutoMovieRigidTransform, IAutoMovieAffordance, IAutoMovieVector3 } from "@automovie/interface";

/**
 * The admitted board frame and its rectangular deck envelope.
 */
export interface ISurfaceBoardDeck {
  /**
   * Sample the board's own world frame on this action's clock.
   */
  at(t: number): IAutoMovieRigidTransform;
  /**
   * Get a named contact in board-local metres.
   */
  site(id: string, kind: IAutoMovieAffordance["kind"]): IAutoMovieVector3;
  /**
   * Verify a site lies on the board's material top and inside its extent.
   */
  plant(point: IAutoMovieVector3, name: string): void;
  /**
   * The deck's centre in board-local metres.
   */
  centre: IAutoMovieVector3;
  /**
   * The deck's side-to-side extent in metres.
   */
  width: number;
  /**
   * The deck's nose-to-tail extent in metres.
   */
  length: number;
}
