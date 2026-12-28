/**
 * Caller-declared registration of already evaluated indexed source triangles.
 * Container inspection cannot establish these facts. A host loader applies node
 * transforms and evaluated deformation before this handoff, and states the unit.
 * The recovery package checks structure, not the truth of an unknown pose or
 * visibility mask. Unknown facts belong in uncertainty rather than guesses.
 */
export interface IAutoMovieRecoveryRegistration {
  /**
   * Length in metres of the unit in which the positions and the translation
   * below are given: 0.001 for millimetres, 0.0254 for inches, 1 for metres.
   * Recovery converts the positions once, where they enter.
   *
   * @exclusiveMinimum 0
   */
  metresPerUnit: number;

  /** Stable caller-defined physical coordinate-frame name. */
  frame: string;

  /** Engine cross products use a right-handed registered frame. */
  handedness: "right-handed";

  /** Already applied source-to-registered homogeneous matrix, column-major. */
  sourceToRegistered: [
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
  ];

  /** Description or identity of the pose evaluated by the source loader. */
  evaluatedPose: string;

  /** Every component supplied by the evaluated host population is retained. */
  componentPolicy: "all-evaluated";

  /**
   * Unknown source visibility, material, transform or pose facts remain
   * explicit.
   */
  uncertainty: string[];
}
