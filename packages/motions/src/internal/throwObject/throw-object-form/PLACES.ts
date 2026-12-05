import type { IAutoMovieMotionHumanThrowObjectForm, IAutoMovieVector3 } from "@automovie/interface";

import type { EntryEntryItem } from "./EntryEntryItem";

/*
 * The throw's form: every coefficient of its launch, its clock, its trunk and
 * its hand's places by style, each with its source or marked provisional where
 * no study read gives the value. Read by `throwObject`.
 *
 * Rugby uses the side-to-side reactive releases assessed by Pavely et al. (PMID
 * 19897167). Gridiron delivery uses the shoulder loading and torso reversal
 * phases in PMID 40719675 (PMCID PMC12317801). The grounded snap is released
 * between the centre's legs toward the quarterback. Sport coefficients are
 * provisional staging values.
 */

/**
 * The hand's grip places around the throwing shoulder, in arm lengths of the
 * performer's floor frame: `x` toward the throwing side, `y` up, `z` forward
 * (provisional). The chamber and the finish are read from the standing
 * shoulder; the release from the shoulder of the trunk's release pose, and
 * for a style with an `ELBOW` only its direction is read, its distance being
 * the arm's at that flexion.
 */
export const PLACES: Readonly<
  Record<
    IAutoMovieMotionHumanThrowObjectForm.Style,
    Record<EntryEntryItem, IAutoMovieVector3>
  >
> = {
  overarm: {
    chamber: { x: 0.35, y: 0.25, z: -0.6 },
    release: { x: 0.2, y: 0.35, z: 0.35 },
    finish: { x: -0.5, y: -0.7, z: 0.4 },
  },
  underarm: {
    chamber: { x: 0.3, y: -0.9, z: -0.55 },
    release: { x: 0.15, y: -0.65, z: 0.55 },
    finish: { x: 0.1, y: 0.1, z: 0.6 },
  },
  toss: {
    chamber: { x: 0.2, y: -0.75, z: -0.1 },
    release: { x: 0.1, y: -0.4, z: 0.55 },
    finish: { x: 0.05, y: -0.2, z: 0.6 },
  },
  // Provisional landmarks in arm lengths. The windmill's chamber ends
  // the arm circle and its release runs close to the throwing hip.
  windmill: {
    chamber: { x: 0.26, y: -0.82, z: -0.16 },
    release: { x: 0.22, y: -0.89, z: 0.18 },
    finish: { x: 0.25, y: -0.05, z: 0.77 },
  },
  cricket: {
    chamber: { x: 0.29, y: -0.32, z: -0.76 },
    release: { x: 0.06, y: 0.91, z: 0.13 },
    finish: { x: -0.38, y: -0.71, z: 0.36 },
  },
  bowling: {
    chamber: { x: 0.23, y: -0.5, z: -0.79 },
    release: { x: 0.13, y: -0.94, z: 0.12 },
    finish: { x: 0.23, y: -0.3, z: 0.79 },
  },
  rugby: {
    chamber: { x: -0.1, y: -0.58, z: 0.38 },
    release: { x: -0.85, y: -0.38, z: 0.24 },
    finish: { x: -1.05, y: -0.35, z: 0.2 },
  },
  gridironPass: {
    chamber: { x: 0.4, y: 0.38, z: -0.42 },
    release: { x: 0.15, y: 0.55, z: 0.43 },
    finish: { x: -0.36, y: -0.42, z: 0.52 },
  },
  gridironSnap: {
    chamber: { x: -0.28, y: -0.73, z: 0.29 },
    release: { x: -0.28, y: -0.45, z: -0.76 },
    finish: { x: -0.18, y: -0.52, z: -0.45 },
  },
};
