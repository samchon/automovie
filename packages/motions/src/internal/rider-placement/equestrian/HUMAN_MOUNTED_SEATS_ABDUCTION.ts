/*
 * The key postures of the mounted seat kinds
 * (`IAutoMovieMotionHumanMounted.Seat`), each solved in the carrier contact's
 * model-aligned frame from the body's own measures and the carrier's own
 * contacts.
 *
 * The side-saddle seat (`aside`) follows the Side Saddle Association's
 * arrangement: the rider sits "absolutely straight and square", the right leg
 * "goes around the top" pommel "and then hangs down", and the left foot is "in
 * a stirrup" (https://sidesaddleassociation.co.uk/introsidesaddle.asp). The
 * vaulting seats follow the FEI guidelines as Equestrian Australia's 2024
 * descriptions extract them: in the basic seat "the arms are stretched to each
 * side along the frontal plane, with the fingertips at eye level", and in the
 * bench the vaulter kneels on the back with the hands on the handles. Every
 * angle not given by a source is marked provisional.
 */
/**
 * The shoulder abduction that holds an arm level to the side, degrees; the
 * basic seat raises it by the angle that brings the fingertips to eye level
 * (`basic`).
 */
export const HUMAN_MOUNTED_SEATS_ABDUCTION: number = 90;
