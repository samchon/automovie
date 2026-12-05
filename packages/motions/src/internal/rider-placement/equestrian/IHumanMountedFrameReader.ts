import type { IAutoMovieRigidTransform } from "@automovie/interface";

/*
 * The moving frame a mounted performance is planned in: one of the carrier's
 * own contacts, read where the carrier has it at each film second, with its
 * axes turned back to the carrier model's own (`+Z` the carrier's front, `+Y`
 * its up, `+X` its left). A contact on a horse's trunk rides the trunk's pitch
 * and bob as well as the horse's trajectory, so a posture carried by this frame
 * stays on the saddle or the pad the contact belongs to.
 */
/**
 * A carrier frame at a film second.
 */
export type IHumanMountedFrameReader = (t: number) => IAutoMovieRigidTransform;
