/** Synapse, the public feed of notes, is on hold. With `SYNAPSE=on` its posts can be read and made again.
 * The app has its own switch, in mobile/src/lib/features.ts. */
export const SYNAPSE = process.env.SYNAPSE === "on";
