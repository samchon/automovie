/*
 * A rejected candidate's actual obstruction, supplied by the native pair model.
 */
export namespace fixedSeatWorkingPostures {
  export interface IFeedback {
    /*
     * The failed static evaluation identified a neck or head surface inside an
     * arm.
     */
    neck: boolean;
  }
}
