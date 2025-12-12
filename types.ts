export enum InstrumentZone {
  PIPA = 'PIPA',   // Zone A: Left
  FLUTE = 'FLUTE', // Zone B: Center
  DRUM = 'DRUM',   // Zone C: Right
  NONE = 'NONE'
}

export interface HandPoint {
  x: number;
  y: number;
  z: number;
}

export interface HandData {
  left: HandPoint | null; // Tip of index or wrist
  right: HandPoint | null;
  leftVel: HandPoint;
  rightVel: HandPoint;
}

// Global types for MediaPipe loaded via CDN script tags
declare global {
  interface Window {
    Hands: any;
    Camera: any;
    drawConnectors: any;
    drawLandmarks: any;
    HAND_CONNECTIONS: any;
  }
}