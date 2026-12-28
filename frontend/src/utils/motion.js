/**
 * Shared Oppo / ColorOS-inspired elastic spring presets for SmartSeek.
 * Only animate GPU-composited properties (`transform`, `opacity`).
 */

export const ELASTIC_SPRING = {
  type: 'spring',
  stiffness: 320,
  damping: 24,
  mass: 0.8,
};

export const RUBBER_BAND = {
  type: 'spring',
  stiffness: 260,
  damping: 18,
  mass: 0.9,
};

export const GENTLE_SETTLE = {
  type: 'spring',
  stiffness: 200,
  damping: 26,
};

/** Reusable tactile squish-and-bounce button props */
export const SQUISH_BUTTON = {
  whileHover: { scale: 1.02 },
  whileTap: { scale: 0.94, scaleX: 1.04 },
  transition: ELASTIC_SPRING,
};

/** Reusable rubber-band drag & snap-back props for cards */
export const RUBBER_CARD_PROPS = {
  whileHover: { scale: 1.025, y: -3 },
  whileTap: { scale: 0.96 },
  drag: true,
  dragConstraints: { top: 0, bottom: 0, left: 0, right: 0 },
  dragElastic: 0.18,
  dragTransition: { bounceStiffness: 320, bounceDamping: 22 },
  transition: RUBBER_BAND,
};

/** Vertical rubber-band drag for stacked list cards */
export const RUBBER_CARD_Y_PROPS = {
  whileHover: { scale: 1.02, y: -2 },
  whileTap: { scale: 0.97 },
  drag: 'y',
  dragConstraints: { top: 0, bottom: 0 },
  dragElastic: 0.16,
  dragTransition: { bounceStiffness: 320, bounceDamping: 22 },
  transition: RUBBER_BAND,
};
