import type { IHumanStagePisteKind } from "./IHumanStagePisteKind";
import type { IHumanStagePisteActor } from "./IHumanStagePisteActor";
import type { IHumanStagePisteResult } from "./IHumanStagePisteResult";

/**
 * Two performers, the footwork's clock and the screenplay's result.
 */
export interface IHumanStagePisteTake {
  /**
   * Unique prefix of the bout's schedule anchors.
   */
  anchor: string;

  /**
   * The weapon.
   */
  kind: IHumanStagePisteKind;

  /**
   * The performer who attacks first.
   */
  first: IHumanStagePisteActor;

  /**
   * The performer who answers.
   */
  second: IHumanStagePisteActor;

  /**
   * Positive common duration of each advance of the approach, in seconds.
   */
  duration: number;

  /**
   * Share in [0, 1] of the shift's duration for its `propCue` editing event;
   * none when absent.
   */
  cue?: number;

  /**
   * Scripted result of the exchange.
   */
  result: IHumanStagePisteResult;

  /**
   * Optional opening separation and minimum reserve between the floor marks,
   * both in metres.
   */
  reserve?: readonly [opening: number, minimum: number];
}
