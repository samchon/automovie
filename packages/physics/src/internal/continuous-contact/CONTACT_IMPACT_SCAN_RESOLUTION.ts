/**
 * The bracket width at which a contact's second is taken, seconds: a thousandth
 * of the microsecond the contact specifications and a hit's id resolve (`1e-6`
 * s), so the second read at that precision does not depend on where in the
 * bracket the search stopped.
 */
export const CONTACT_IMPACT_SCAN_RESOLUTION: number = 1e-9;
