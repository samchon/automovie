/** External inputs read while placing one non-trial intent during a provisional pass. */
export interface IHumanPlacementDependency {
  /** Entity ids passed to `context.entity(id)`. */
  readonly readEntities: Set<string>;

  /** Other performer subject ids passed to `context.performer(subject)`. */
  readonly readPerformers: Set<string>;

  /** Whether `context.forces` was read. */
  readForces: boolean;

  /** Whether any cross-performer channel (`prop`, `meeting`, `timing`, `action`, `prepareAim`, `cue`, scheduled `time`, `prepareDemands`, layer or overlay) was read. */
  readOpaque: boolean;
}
