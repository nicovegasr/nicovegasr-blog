/**
 * The trail on its time axis T (in "seconds" of trail, driven by the scroll):
 * the camp postcard, the clouds, the descent through what I bring, the staircase of my journey
 * and the moor of what I know, with the contact card and, if there are figures, GitHub at the end.
 */
export const TRAIL = {
  /** The clouds start closing over the camp… */
  cloudsClose: 4.3,
  /** …hide it enough here that the camp stops being the scene (no more wind, no more stones)… */
  campLeft: 5,
  /** …cover it completely here, when the camp gives way to the descent… */
  campEnd: 5.15,
  /** …and open again from here. */
  cloudsOpen: 5.45,
  descentStart: 5.6,
  /** Last stretch of the descent, where the mist hides the change of scene. */
  mistStart: 19,
  staircaseStart: 20,
  moorStart: 35,
  /** The mascot enters the moor a moment after it fades in. */
  moorWalkStart: 35.4,
} as const;

/** Total length of the trail; with GitHub there is one more stop. */
export const trailLength = (hasGitHub: boolean): number => (hasGitHub ? 80 : 72);

export type SceneName = 'camp' | 'descent' | 'staircase' | 'moor';

export const sceneAt = (T: number): SceneName => {
  if (T < TRAIL.campLeft) return 'camp';
  if (T >= TRAIL.moorStart) return 'moor';
  if (T >= TRAIL.staircaseStart) return 'staircase';
  return 'descent';
};

/**
 * On the moor: walking in, one stop per skill area, then the walk to the end.
 * Times are seconds of trail; places are x on the moor's drawing (scenery/MoorLandscape.astro).
 */
export const MOOR = {
  walk: 1.1,
  dwell: 4.2,
  /** The mascot walks in from off the left edge to the first station. */
  enterFrom: -60,
  stations: [340, 760, 1180, 1600, 2020, 2440],
  /** Each station's signpost stands this far to the right of the mascot. */
  signOffset: 70,
  /** After the last station the mascot walks a little further to the contact card. */
  toContact: 220,
  contactWalk: 1.4,
  /** The contact card shows this long after the last station, and fades in over `contactFade`. */
  contactShows: 1.6,
  contactFade: 0.5,
  /** The GitHub stop starts this long after the end of the stations… */
  githubDelay: 5.2,
  /** …at this x, with the board to its right. */
  githubX: 3260,
  githubWalk: 2.5,
  boardOffset: 140,
  width: 2980,
  widthWithGitHub: 4300,
  /** Where the mascot's feet stand. */
  ground: 590,
  /** The camera keeps the mascot this far from the left edge, and closer to it at the GitHub stop to show the board. */
  cameraLead: 820,
  cameraLeadAtGitHub: 420,
} as const;

/** Time on the moor when the last station is done (walk in, six stops and five walks between). */
export const moorStationsEnd = (): number =>
  MOOR.walk + MOOR.stations.length * MOOR.dwell + (MOOR.stations.length - 1) * MOOR.walk;

export const githubStart = (): number => moorStationsEnd() + MOOR.githubDelay;

/** T at which the contact card shows (and the trail's end, without GitHub, has to leave room for it). */
export const contactAt = (): number => TRAIL.moorWalkStart + moorStationsEnd() + MOOR.contactShows;

/** The stage the map marks as reached: -1 at the camp, then descent, lake, staircase, moor and arrival. */
export const mapStage = (T: number): number => {
  const scene = sceneAt(T);
  if (scene === 'camp') return -1;
  if (scene === 'descent') return 0;
  if (scene === 'staircase') return T - TRAIL.staircaseStart < 1.2 ? 1 : 2;
  return T - TRAIL.moorWalkStart > moorStationsEnd() ? 4 : 3;
};
