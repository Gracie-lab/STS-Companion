
import { createContext, useContext } from "react";

// Initialize context with a comprehensive set of default values
// This will be shared between the Layout (Provider) and any page (Consumer).
export const AudioContext = createContext({
  currentAudioMetadata: null,
  isPlaying: false,
  isSpeaking: false,
  currentTime: 0,
  duration: 0,
  playbackRate: 1,
  volume: 1,
  setupAudio: () => console.warn("Audio provider not yet configured"),
  togglePlay: () => {},
  seek: () => {},
  skip: () => {},
  setPlaybackRate: () => {},
  closePlayer: () => {},
  setVolume: () => {},
});

export const useAudio = () => useContext(AudioContext);
