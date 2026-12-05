/*
 * A two-performer bout on a piste or a kendo court. The opening distance is
 * authored by the marks; each advance of the approach covers at most 0.3 m
 * (`HumanStagePiste.ADVANCE`, about a foot, provisional) in the `duration` the
 * take gives it, so the approach lasts the advances' count times that. The epee
 * scores a double touch when the two touches fall within 0.04 s
 * (`HumanStagePiste.DOUBLE`, FIE). The attack is the weapon's own blade timing
 * (`IAutoMovieMotionHumanSword`): a lunge's point at 2.6 to 3.2 m/s for foil
 * and epee, a cut at 6 to 10 m/s for sabre and kendo. From their opening marks
 * both close the distance in advances of the weapon's own footwork, then the
 * first attacks and the screenplay's result decides the exchange. A touch for
 * the first lands its attack; one for the second has the attack parried and the
 * second riposte; the epee's double touch lands both attacks at one instant,
 * each blade following the other performer as it lunges; no touch has the
 * attack parried and left there. The result is announced at the decisive
 * instant of the touch that scores, or of the parry that closes the attack.
 *
 * The rules are checked before anything is placed. A touch must aim at the
 * weapon's valid target (FIE Technical Rules): the foil's trunk, every region
 * for the epee, and for the sabre every region above the waist. A kendo strike
 * must aim at a struck region of the opponent's armour (FIK, The Regulations of
 * Kendo Shiai and Shinpan, Articles 12 and 14): the men, the kote, either side
 * of the do or the tsuki. Only the epee scores a double touch. The blade
 * actions refuse a target out of reach.
 */
/**
 * The weapon of the bout.
 */
export type IHumanStagePisteKind = "foil" | "epee" | "sabre" | "kendo";
