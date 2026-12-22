export const FPS = 60;
export const DURATION = 900;
export const W = 1080;
export const H = 1920;
// Palette taken from the live site's style.css (purple/pink/lime/blue on deep violet-black)
export const C = { bg: '#0e0620', pink: '#ff3d9a', lime: '#d4ff3a', violet: '#8a5cff', blue: '#2a32d6', purple: '#2a0a57', white: '#F4F0FF' };

// Audio cue frames (single source of truth for the video AND the audio mixer).
export const CUES = {
  sub_drop: [0, 108, 580, 895],
  swish: [108, 150, 192, 312, 380, 614, 660],
  click: [372, 430, 540],
};
export const PHONE = { in: 312, tapCard: 372, modal: 380, tapPill: 430, fill: 448, tapBook: 540, stamp: 580, ticket: 616, out: 650 };
