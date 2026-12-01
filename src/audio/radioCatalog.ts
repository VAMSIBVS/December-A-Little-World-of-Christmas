import type { RadioStationId } from '../types/world';

export type SynthInstrumentVoice = 'piano' | 'celesta' | 'rhodes' | 'acoustic' | 'harp' | 'lofi';

export interface SynthSequenceStep {
  melodyHz?: number;
  chordHz?: number[];
  bassHz?: number;
  durBeats?: number;
  velocity?: number;
  softBeat?: boolean;
}

export interface SynthTrackProfile {
  voice: SynthInstrumentVoice;
  bpm: number;
  swing?: number;
  steps: SynthSequenceStep[];
}

export interface RadioTrack {
  id: string;
  stationId: RadioStationId;
  title: string;
  artist: string;
  durationSec: number;
  kind: 'audio' | 'synth';
  moodTag: string;
  audioSrc?: string;
  synthProfile?: SynthTrackProfile;
}

export interface RadioStation {
  id: RadioStationId;
  name: string;
  frequency: string;
  dialPercent: number;
  emoji: string;
  tagline: string;
  accent: string;
  gradientFrom: string;
  gradientTo: string;
}

export const RADIO_STATIONS: RadioStation[] = [
  {
    id: 'winter-dreams',
    name: 'Winter Memories',
    frequency: '92.4 FM',
    dialPercent: 12,
    emoji: '❄️',
    tagline: 'Soft snowfall, quiet fireside & beloved winter melodies',
    accent: '#c89f5d',
    gradientFrom: '#2c1913',
    gradientTo: '#140c0a',
  },
  {
    id: 'classic-christmas',
    name: 'Christmas Classics',
    frequency: '96.8 FM',
    dialPercent: 32,
    emoji: '🎄',
    tagline: 'Timeless holiday bells & warm December carols',
    accent: '#d4a362',
    gradientFrom: '#182a21',
    gradientTo: '#111613',
  },
  {
    id: 'cinematic-christmas',
    name: 'Snowfall FM',
    frequency: '101.2 FM',
    dialPercent: 54,
    emoji: '🕯️',
    tagline: 'Firelight scores for quiet nights by the frozen lake',
    accent: '#c89f5d',
    gradientFrom: '#3a181e',
    gradientTo: '#160b0e',
  },
  {
    id: 'cozy-cabin',
    name: 'Cozy Nights',
    frequency: '104.6 FM',
    dialPercent: 74,
    emoji: '🪵',
    tagline: 'Warm acoustic strings, mellow Rhodes & hearthside chords',
    accent: '#d9b072',
    gradientFrom: '#2b1b12',
    gradientTo: '#150e0a',
  },
  {
    id: 'christmas-lofi',
    name: 'Fireplace Radio',
    frequency: '107.9 FM',
    dialPercent: 90,
    emoji: '☕',
    tagline: 'Dusty vinyl warmth & slow late-night chords',
    accent: '#c99b63',
    gradientFrom: '#251a17',
    gradientTo: '#130d0c',
  },
];

// Equal-temperament MIDI-style note helpers in Hz
const N = {
  C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0, Bb3: 233.08, B3: 246.94,
  C4: 261.63, D4: 293.66, Eb4: 311.13, E4: 329.63, F4: 349.23, Fs4: 369.99, G4: 392.0, Ab4: 415.3, A4: 440.0, Bb4: 466.16, B4: 493.88,
  C5: 523.25, D5: 587.33, Eb5: 622.25, E5: 659.25, F5: 698.46, Fs5: 739.99, G5: 783.99, A5: 880.0,
};

export const RADIO_TRACKS: RadioTrack[] = [
  // ❄️ WINTER DREAMS
  {
    id: 'wd-snowman',
    stationId: 'winter-dreams',
    title: 'Snowman',
    artist: 'Sia',
    durationSec: 172,
    kind: 'audio',
    moodTag: 'Warm Vinyl',
    audioSrc: '/songs/Snowman.mp3',
  },
  {
    id: 'wd-love-story',
    stationId: 'winter-dreams',
    title: 'Love Story',
    artist: 'Indila',
    durationSec: 284,
    kind: 'audio',
    moodTag: 'Midnight Waltz',
    audioSrc: '/songs/Love%20Story.mp3',
  },

  // 🎄 CHRISTMAS CLASSICS
  {
    id: 'cl-carol-bells',
    stationId: 'classic-christmas',
    title: 'Carol of the Bells',
    artist: 'Holiday Orchestra',
    durationSec: 186,
    kind: 'audio',
    moodTag: 'Classic Tape',
    audioSrc: '/songs/Carol%20of%20the%20Bells.mp3',
  },
  {
    id: 'cl-carol-home-alone',
    stationId: 'classic-christmas',
    title: 'Carol of the Bells (Home Alone)',
    artist: 'John Williams',
    durationSec: 91,
    kind: 'audio',
    moodTag: 'Silver Bells',
    audioSrc: '/songs/Carol%20of%20the%20Bells%20(From%20Home%20Alone%20).mp3',
  },

  // 🕯️ COZY CABIN
  {
    id: 'cc-fireside-waltz',
    stationId: 'cozy-cabin',
    title: 'Fireside Jazz Waltz',
    artist: 'Cabin Sessions',
    durationSec: 104,
    kind: 'synth',
    moodTag: 'Mellow Rhodes',
    synthProfile: {
      voice: 'rhodes',
      bpm: 76,
      swing: 0.14,
      steps: [
        { melodyHz: N.E4, chordHz: [N.C3, N.E3, N.G3, N.B3, N.D4], bassHz: N.C3 * 0.5, durBeats: 1.0 },
        { melodyHz: N.G4, durBeats: 1.0 },
        { melodyHz: N.B4, durBeats: 1.0 },
        { melodyHz: N.A4, chordHz: [N.A3 * 0.5, N.C4, N.E4, N.G4], bassHz: N.A3 * 0.5, durBeats: 2.0 },
        { melodyHz: N.G4, durBeats: 1.0 },
        { melodyHz: N.F4, chordHz: [N.D3, N.F3, N.A3, N.C4, N.E4], bassHz: N.D3 * 0.5, durBeats: 1.5 },
        { melodyHz: N.E4, durBeats: 1.5 },
        { melodyHz: N.D4, chordHz: [N.G3 * 0.5, N.F3, N.A3, N.B3, N.E4], bassHz: N.G3 * 0.5, durBeats: 3.0 },
      ],
    },
  },
  {
    id: 'cc-cedar-strings',
    stationId: 'cozy-cabin',
    title: 'Cedar & Acoustic Strings',
    artist: 'Cabin Sessions',
    durationSec: 96,
    kind: 'synth',
    moodTag: 'Warm Acoustic',
    synthProfile: {
      voice: 'acoustic',
      bpm: 74,
      steps: [
        { melodyHz: N.D4, chordHz: [N.G3, N.B3, N.D4], bassHz: N.G3 * 0.5, durBeats: 1.0 },
        { melodyHz: N.G4, durBeats: 1.0 },
        { melodyHz: N.B4, durBeats: 1.0 },
        { melodyHz: N.A4, chordHz: [N.E3, N.G3, N.B3, N.D4], bassHz: N.E3 * 0.5, durBeats: 1.5 },
        { melodyHz: N.G4, durBeats: 1.5 },
        { melodyHz: N.E4, chordHz: [N.C3, N.E3, N.G3, N.B3], bassHz: N.C3 * 0.5, durBeats: 2.0 },
        { melodyHz: N.Fs4, chordHz: [N.D3, N.Fs4 * 0.5, N.A3, N.C4], bassHz: N.D3 * 0.5, durBeats: 2.0 },
      ],
    },
  },
  {
    id: 'cc-velvet-cocoa',
    stationId: 'cozy-cabin',
    title: 'Velvet Cocoa Evening',
    artist: 'Hearth Trio',
    durationSec: 100,
    kind: 'synth',
    moodTag: 'Soft Jazz Piano',
    synthProfile: {
      voice: 'piano',
      bpm: 70,
      swing: 0.12,
      steps: [
        { melodyHz: N.C5, chordHz: [N.F3, N.A3, N.C4, N.E4], bassHz: N.F3 * 0.5, durBeats: 1.5 },
        { melodyHz: N.A4, durBeats: 1.5 },
        { melodyHz: N.G4, chordHz: [N.D3, N.F3, N.A3, N.C4], bassHz: N.D3 * 0.5, durBeats: 1.5 },
        { melodyHz: N.F4, durBeats: 1.5 },
        { melodyHz: N.E4, chordHz: [N.G3, N.Bb3, N.D4, N.F4], bassHz: N.G3 * 0.5, durBeats: 1.5 },
        { melodyHz: N.D4, durBeats: 1.5 },
        { melodyHz: N.C4, chordHz: [N.C3, N.E3, N.G3, N.Bb3], bassHz: N.C3 * 0.5, durBeats: 3.0 },
      ],
    },
  },

  // 🎄 CLASSIC CHRISTMAS (Requested Favorites + Built-In Public Domain Classics)
  {
    id: 'cl-jingle-bells',
    stationId: 'classic-christmas',
    title: 'Jingle Bells',
    artist: 'Christmas Classic (Gentle Arrangement)',
    durationSec: 88,
    kind: 'synth',
    moodTag: 'Playable Classic',
    synthProfile: {
      voice: 'celesta',
      bpm: 92,
      steps: [
        { melodyHz: N.E4, chordHz: [N.C3, N.G3, N.E4], bassHz: N.C3 * 0.5, durBeats: 1 },
        { melodyHz: N.E4, durBeats: 1 },
        { melodyHz: N.E4, durBeats: 2 },
        { melodyHz: N.E4, chordHz: [N.C3, N.G3, N.E4], bassHz: N.C3 * 0.5, durBeats: 1 },
        { melodyHz: N.E4, durBeats: 1 },
        { melodyHz: N.E4, durBeats: 2 },
        { melodyHz: N.E4, chordHz: [N.C3, N.E3, N.G3], bassHz: N.C3 * 0.5, durBeats: 1 },
        { melodyHz: N.G4, durBeats: 1 },
        { melodyHz: N.C4, durBeats: 1.5 },
        { melodyHz: N.D4, durBeats: 0.5 },
        { melodyHz: N.E4, chordHz: [N.C3, N.E3, N.G3, N.B3], bassHz: N.C3 * 0.5, durBeats: 4 },
        { melodyHz: N.F4, chordHz: [N.F3, N.A3, N.C4], bassHz: N.F3 * 0.5, durBeats: 1 },
        { melodyHz: N.F4, durBeats: 1 },
        { melodyHz: N.F4, durBeats: 1.5 },
        { melodyHz: N.F4, durBeats: 0.5 },
        { melodyHz: N.F4, chordHz: [N.C3, N.E3, N.G3], bassHz: N.C3 * 0.5, durBeats: 1 },
        { melodyHz: N.E4, durBeats: 1 },
        { melodyHz: N.E4, durBeats: 1.5 },
        { melodyHz: N.E4, durBeats: 0.5 },
        { melodyHz: N.E4, chordHz: [N.D3, N.Fs4 * 0.5, N.A3], bassHz: N.D3 * 0.5, durBeats: 1 },
        { melodyHz: N.D4, durBeats: 1 },
        { melodyHz: N.D4, durBeats: 1 },
        { melodyHz: N.E4, durBeats: 1 },
        { melodyHz: N.D4, chordHz: [N.G3 * 0.5, N.D3, N.G3], bassHz: N.G3 * 0.5, durBeats: 2 },
        { melodyHz: N.G4, durBeats: 2 },
      ],
    },
  },
  {
    id: 'cl-silent-night',
    stationId: 'classic-christmas',
    title: 'Silent Night',
    artist: 'Traditional Carol (Soft Piano)',
    durationSec: 102,
    kind: 'synth',
    moodTag: 'Playable Classic',
    synthProfile: {
      voice: 'piano',
      bpm: 66,
      steps: [
        { melodyHz: N.G4, chordHz: [N.C3, N.E3, N.G3], bassHz: N.C3 * 0.5, durBeats: 1.5 },
        { melodyHz: N.A4, durBeats: 0.5 },
        { melodyHz: N.G4, durBeats: 1.0 },
        { melodyHz: N.E4, chordHz: [N.C3, N.G3, N.C4], bassHz: N.C3 * 0.5, durBeats: 3.0 },
        { melodyHz: N.G4, chordHz: [N.C3, N.E3, N.G3], bassHz: N.C3 * 0.5, durBeats: 1.5 },
        { melodyHz: N.A4, durBeats: 0.5 },
        { melodyHz: N.G4, durBeats: 1.0 },
        { melodyHz: N.E4, chordHz: [N.C3, N.G3, N.C4], bassHz: N.C3 * 0.5, durBeats: 3.0 },
        { melodyHz: N.D5, chordHz: [N.G3, N.B3, N.D4, N.F4], bassHz: N.G3 * 0.5, durBeats: 2.0 },
        { melodyHz: N.D5, durBeats: 1.0 },
        { melodyHz: N.B4, durBeats: 3.0 },
        { melodyHz: N.C5, chordHz: [N.C3, N.E3, N.G3, N.C4], bassHz: N.C3 * 0.5, durBeats: 2.0 },
        { melodyHz: N.C5, durBeats: 1.0 },
        { melodyHz: N.G4, durBeats: 3.0 },
      ],
    },
  },
  {
    id: 'cl-greensleeves',
    stationId: 'classic-christmas',
    title: 'What Child Is This (Greensleeves)',
    artist: 'Traditional Winter Lute & Harp',
    durationSec: 96,
    kind: 'synth',
    moodTag: 'Playable Classic',
    synthProfile: {
      voice: 'harp',
      bpm: 72,
      steps: [
        { melodyHz: N.A4, durBeats: 1.0 },
        { melodyHz: N.C5, chordHz: [N.A3 * 0.5, N.E3, N.A3, N.C4], bassHz: N.A3 * 0.5, durBeats: 2.0 },
        { melodyHz: N.D5, durBeats: 1.0 },
        { melodyHz: N.E5, chordHz: [N.G3 * 0.5, N.D3, N.G3, N.B3], bassHz: N.G3 * 0.5, durBeats: 1.5 },
        { melodyHz: N.F5, durBeats: 0.5 },
        { melodyHz: N.E5, durBeats: 1.0 },
        { melodyHz: N.D5, chordHz: [N.F3, N.A3, N.C4], bassHz: N.F3 * 0.5, durBeats: 2.0 },
        { melodyHz: N.B4, durBeats: 1.0 },
        { melodyHz: N.G4, chordHz: [N.E3, N.G3, N.B3], bassHz: N.E3 * 0.5, durBeats: 1.5 },
        { melodyHz: N.A4, durBeats: 0.5 },
        { melodyHz: N.B4, durBeats: 1.0 },
        { melodyHz: N.C5, chordHz: [N.A3 * 0.5, N.E3, N.A3, N.C4], bassHz: N.A3 * 0.5, durBeats: 2.0 },
        { melodyHz: N.A4, durBeats: 2.0 },
      ],
    },
  },
  // 🕯️ CINEMATIC CHRISTMAS
  {
    id: 'cm-narnia-firepit',
    stationId: 'cinematic-christmas',
    title: 'Narnia Firepit',
    artist: 'Harry Gregson-Williams',
    durationSec: 183,
    kind: 'audio',
    moodTag: 'Fireside Score',
    audioSrc: '/songs/Narnia%20Firepit.mp3',
  },
  {
    id: 'cm-alex-theme',
    stationId: 'cinematic-christmas',
    title: "Alex's Theme",
    artist: 'Winter Score',
    durationSec: 150,
    kind: 'audio',
    moodTag: 'Quiet Strings',
    audioSrc: "/songs/Alex's%20Theme.mp3",
  },

  // ☕ CHRISTMAS LOFI
  {
    id: 'lf-snowy-study',
    stationId: 'christmas-lofi',
    title: 'Snowy Study Desk',
    artist: 'Pine & Vinyl',
    durationSec: 96,
    kind: 'synth',
    moodTag: 'Lo-Fi Beats',
    synthProfile: {
      voice: 'lofi',
      bpm: 72,
      swing: 0.16,
      steps: [
        { melodyHz: N.A4, chordHz: [N.D3, N.F3, N.A3, N.C4, N.E4], bassHz: N.D3 * 0.5, durBeats: 1.0, softBeat: true },
        { melodyHz: N.C5, durBeats: 1.0 },
        { melodyHz: N.E5, durBeats: 1.0, softBeat: true },
        { melodyHz: N.D5, durBeats: 1.0 },
        { melodyHz: N.B4, chordHz: [N.G3 * 0.5, N.F3, N.A3, N.B3, N.E4], bassHz: N.G3 * 0.5, durBeats: 1.0, softBeat: true },
        { melodyHz: N.A4, durBeats: 1.0 },
        { melodyHz: N.G4, durBeats: 1.0, softBeat: true },
        { melodyHz: N.E4, chordHz: [N.C3, N.E3, N.G3, N.B3, N.D4], bassHz: N.C3 * 0.5, durBeats: 2.0 },
        { melodyHz: N.D4, durBeats: 1.0, softBeat: true },
        { melodyHz: N.E4, durBeats: 1.0 },
      ],
    },
  },
  {
    id: 'lf-hot-cocoa',
    stationId: 'christmas-lofi',
    title: 'Hot Cocoa & Soft Beats',
    artist: 'Pine & Vinyl',
    durationSec: 102,
    kind: 'synth',
    moodTag: 'Dusty Rhodes',
    synthProfile: {
      voice: 'lofi',
      bpm: 68,
      swing: 0.15,
      steps: [
        { melodyHz: N.G4, chordHz: [N.F3, N.A3, N.C4, N.E4], bassHz: N.F3 * 0.5, durBeats: 1.5, softBeat: true },
        { melodyHz: N.A4, durBeats: 0.5 },
        { melodyHz: N.C5, durBeats: 1.0, softBeat: true },
        { melodyHz: N.A4, chordHz: [N.E3, N.G3, N.B3, N.D4], bassHz: N.E3 * 0.5, durBeats: 1.5 },
        { melodyHz: N.G4, durBeats: 1.5, softBeat: true },
        { melodyHz: N.E4, chordHz: [N.D3, N.F3, N.A3, N.C4], bassHz: N.D3 * 0.5, durBeats: 1.0 },
        { melodyHz: N.D4, durBeats: 1.0, softBeat: true },
        { melodyHz: N.C4, chordHz: [N.C3, N.E3, N.G3, N.B3], bassHz: N.C3 * 0.5, durBeats: 2.0 },
      ],
    },
  },
  {
    id: 'lf-reading-lamp',
    stationId: 'christmas-lofi',
    title: 'Midnight Reading Lamp',
    artist: 'Pine & Vinyl',
    durationSec: 108,
    kind: 'synth',
    moodTag: 'Cozy Study Lo-Fi',
    synthProfile: {
      voice: 'lofi',
      bpm: 66,
      swing: 0.14,
      steps: [
        { melodyHz: N.E4, chordHz: [N.A3 * 0.5, N.E3, N.G3, N.C4, N.E4], bassHz: N.A3 * 0.5, durBeats: 1.0, softBeat: true },
        { melodyHz: N.G4, durBeats: 1.0 },
        { melodyHz: N.A4, durBeats: 1.0, softBeat: true },
        { melodyHz: N.C5, chordHz: [N.F3, N.A3, N.C4, N.E4], bassHz: N.F3 * 0.5, durBeats: 1.5 },
        { melodyHz: N.B4, durBeats: 1.5, softBeat: true },
        { melodyHz: N.A4, chordHz: [N.D3, N.F3, N.A3, N.C4], bassHz: N.D3 * 0.5, durBeats: 1.0 },
        { melodyHz: N.G4, durBeats: 1.0, softBeat: true },
        { melodyHz: N.E4, chordHz: [N.G3 * 0.5, N.D3, N.F3, N.B3], bassHz: N.G3 * 0.5, durBeats: 2.0 },
      ],
    },
  },
];

export function getStationTracks(stationId: RadioStationId): RadioTrack[] {
  return RADIO_TRACKS.filter((t) => t.stationId === stationId);
}

export function getTrackById(trackId: string): RadioTrack {
  return RADIO_TRACKS.find((t) => t.id === trackId) ?? RADIO_TRACKS[0];
}
