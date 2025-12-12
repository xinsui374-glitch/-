export const ZONES = {
  A: { min: 0.1, max: 0.3, name: 'Pipa' },
  B: { min: 0.4, max: 0.6, name: 'Flute' },
  C: { min: 0.7, max: 0.9, name: 'Drum' },
};

export const AUDIO_CONSTANTS = {
  PIPA_VELOCITY_THRESHOLD: 0.015,
  DRUM_VELOCITY_THRESHOLD: 0.03, // Requires a harder hit
  FLUTE_BASE_FREQ: 261.63, // Middle C
  CLAP_DISTANCE_THRESHOLD: 0.08, // Normalized distance between hands to trigger clap
  CLAP_RESET_THRESHOLD: 0.12,    // Distance to reset clap state
};

// The Night Revels of Han Xizai - Part 2 (Drum Scene)
// Source: Wikimedia Commons
export const PAINTING_URL = "https://upload.wikimedia.org/wikipedia/commons/thumb/3/30/The_Night_Revels_of_Han_Xizai_%28Song_copy%29_-_Part_2.jpg/1280px-The_Night_Revels_of_Han_Xizai_%28Song_copy%29_-_Part_2.jpg";