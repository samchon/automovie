/** Which phase of `resolveRounds` produced a contact-solver residual. */
export type ImpactSolvePhase = "compression" | "restitution" | "final-cap";

/** Whether an unresolved residual came from post-projection complementarity, single-touch bracketing, or a compression solve feeding restitution. */
export type ImpactResidualKind =
  | "post-projection"
  | "touch-bracket"
  | "compression-input";

/**
 * Residual and provenance record for coupled contact solves.
 *
 * Backward-compatible with `{ max: number }`: `max` records only accepted solves
 * and compression solves whose impulses fed restitution, while `discardedMax`
 * tracks superseded pre-driven subset trials separately.
 */
export interface IImpactResidual {
  /** Greatest unresolved normalized residual across accepted solves and used compression inputs. */
  max: number;

  /** Zero-based round index (or `ROUNDS` for the final-cap stop) where `max` occurred. */
  round?: number;

  /** Solve phase where `max` occurred. */
  phase?: ImpactSolvePhase;

  /** Provenance category of `max`. */
  source?: ImpactResidualKind;

  /** Local base row index in the group system where the worst mismatch occurred (`-1` if none). */
  row?: number;

  /** Pre-cone normalized complementarity mismatch of the solve that produced `max`. */
  preProjection?: number;

  /** Post-cone normalized complementarity mismatch evaluated on clean `begin + inverse * pushes`. */
  postProjection?: number;

  /** Single-contact bracket residual from `solveTouch` on that solve (`0` when settled). */
  touchBracket?: number;

  /** Greatest residual from superseded pre-driven subset trials that contributed nothing to the accepted impulses. */
  discardedMax?: number;
}
