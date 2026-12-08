/*
 * Getting into a car through its door, leg first: standing beside the door,
 * the person puts the leg nearer the car in over the sill while the other leg
 * stands, lowers the pelvis onto the seat, then brings the trailing leg in as
 * the pelvis swivels to face the way the seat faces, the head ducked under the
 * door's top throughout. Register `HumanTravelCar.getIn` to use it.
 *
 * Most drivers enter leg first: 26 of the 30 drivers Chateauroux and Wang
 * (2010) recorded led with one leg, the other 4 sat down with both legs out
 * (as Shippen and May 2016, Applied Ergonomics, summarise). Komaris et al.
 * (2020, International Biomechanics 7:9) describe the leading knee raised and
 * flexed and its foot landing under the steering wheel while the other foot
 * pivots on the ground, until the buttocks reach the seat 1.2 to 1.9 s after
 * the descent begins (their table 6). The leading leg is the one nearer the
 * car, read from the door's side of the seat, so the entry mirrors between
 * left- and right-hand drive. The movement is a support sequence (`support`):
 * both feet settled (`STAND`), the trailing foot stepped to its pivot beside
 * the sill (`STAND`, event `pivot`), a single-leg stance on it with the leading
 * foot lifted (`STEP`, event `leadIn`), the pelvis lowered onto the seat's
 * socket as the leading foot lands on the cabin floor (`LOWER`, event
 * `seated`), and both feet onto their rests as the seated body swivels to the
 * seat's heading (`SWING`, event `swung`). The trailing foot pivots about its
 * ball on the door's plane under the seat's socket, and leaving it rises
 * `SILL` clear of the pivot, passes `SILL` above the sill and comes down onto
 * its rest from `SILL` above. Seated, the body stays
 * nearest a chair's sitting posture (`SEATED`). A foot steps to the rest the
 * seat declares on its side (`IAutoMovieMotionHumanSeated.ISeat.footrests`);
 * with none it comes in free, for the action after to place. The hand on the
 * side away from the door takes what the seat declares for it
 * (`IAutoMovieMotionHumanSeated.ISeat.handholds`, a driver's steering wheel
 * rim) as the pelvis comes down, placed and turned as a ride holding it is
 * (`HumanMountRider.wrist`), and keeps it; the other arm hangs. The duck bows
 * the trunk, the neck and the head (`BOW`), each by one share of the flexion
 * its range leaves, wherever the crown, inside the door's plane or within
 * `HEAD` of it, would come nearer than `CLEAR` to the opening's top; it is
 * solved at `SAMPLES` instants at plan time and grows and fades over `LEAD`
 * seconds around each, so the head goes down before it reaches the edge, and
 * it leaves the inner hand where the entry puts it as it reaches for its hold
 * and holds it.
 *
 * Refused: an opening narrower than the body's chest (`reach` on `aperture`,
 * with the width needed), and one so low that the crown stays above its top
 * even with the bowing joints flexed to the end of their range (`reach` on
 * `aperture`, with the height needed). First pass: the door's leaf is taken
 * as open, and the body is not checked against the door frame beyond the
 * crown's duck.
 *
 * The crown is read by one reader prepared for the entry
 * (`prepareHumanTrunkReading`). Each sampled instant's search resolves the
 * entry's posture there once and bisects the duck's share, each trial changing
 * the bowing joints' flexion alone; a refusal reports the excess the full duck
 * leaves.
 */
/**
 * Seconds the body stands settled on both feet before the leading leg lifts,
 * and seconds the trailing foot's step to its pivot takes (provisional, not
 * read from a study: Komaris et al. time the entry from the descent, not
 * these steps before it; a quarter second, short of a walking step).
 */
export const HUMAN_TRAVEL_CAR_STAND: number = 0.25;
