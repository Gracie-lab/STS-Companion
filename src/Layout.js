import React, { useState, useEffect, useRef, useContext } from "react";
import { Link, useLocation } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { User } from "@/entities/User";
import { UserProgress } from "@/entities/UserProgress";
import {
  BookOpen,
  FileText,
  User as UserIcon,
  Play,
  Pause,
  SkipForward,
  SkipBack,
  Gauge,
  X,
  Volume2,
  VolumeX,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import BottomTabBar from "./components/layout/BottomTabBar";
import { AudioContext } from "./components/AudioContext"; // Correctly import the context

const adminItems = [
  {
    title: "Manage Lessons",
    url: createPageUrl("Admin"),
    icon: FileText,
  },
  {
    title: "User Management",
    url: createPageUrl("Users"),
    icon: UserIcon,
  }
];

export default function Layout({ children, currentPageName }) {
  const location = useLocation();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Audio Player State
  const audioRef = useRef(null);
  const [currentAudioMetadata, setCurrentAudioMetadata] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [volume, setVolume] = useState(1);

  // TTS State
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [ttsIsPaused, setTtsIsPaused] = useState(false); // New state to track TTS pause

  // New states for enhanced functionality
  const [playbackRate, setPlaybackRate] = useState(1);
  const saveTimeoutRef = useRef(null);
  const ttsUtterancesRef = useRef([]); // Use ref to avoid re-renders
  const currentTtsSegmentIndexRef = useRef(0);

  useEffect(() => {
    loadUser();
  }, []);

  // Auto-pause audio when navigating away from Study page
  useEffect(() => {
    const isOnStudyPage = location.pathname.includes('/Study') || location.pathname.includes('/study');

    if (currentAudioMetadata && isPlaying && !isOnStudyPage) {
      // User navigated away from study page while audio was playing - pause it
      if (currentAudioMetadata.type === 'url' && audioRef.current) {
        audioRef.current.pause();
        setIsPlaying(false);
        // Save current progress immediately when auto-pausing
        saveProgress({ last_audio_position_seconds: audioRef.current.currentTime });
      } else if (currentAudioMetadata.type === 'tts') {
        if (window.speechSynthesis.speaking) {
          window.speechSynthesis.pause();
          setTtsIsPaused(true);
          setIsPlaying(false);
          // Save current progress immediately when auto-pausing
          saveProgress({ last_tts_segment_index: currentTtsSegmentIndexRef.current });
        }
      }
    }
  }, [location.pathname, currentAudioMetadata, isPlaying]); // Dependencies ensure this effect runs when relevant state changes

  const loadUser = async () => {
    try {
      const currentUser = await User.me();
      setUser(currentUser);
    } catch (error) {
      console.log("User not authenticated");
    }
    setLoading(false);
  };

  const saveProgress = async (progressUpdate) => {
    if (!currentAudioMetadata?.userProgress?.id) return;
    try {
      await UserProgress.update(currentAudioMetadata.userProgress.id, progressUpdate);
    } catch (error) {
      console.error("Error saving progress:", error);
    }
  };

  const setupAudio = async (track) => {
    if (!track) return;

    closePlayer(); // Always close previous player state before setting up new

    setCurrentAudioMetadata(track);

    try {
      if (track.type === 'url' && track.url) {
        // Handle pre-recorded audio
        if (audioRef.current) {
          audioRef.current.src = track.url;
          audioRef.current.playbackRate = playbackRate;
          audioRef.current.volume = volume; // Set initial volume
          audioRef.current.load();

          const audioEl = audioRef.current;
          const handleCanPlay = async () => {
            if (track.userProgress?.last_audio_position_seconds) {
              audioEl.currentTime = track.userProgress.last_audio_position_seconds;
            }
            await audioEl.play();
            setIsPlaying(true);
            setIsSpeaking(false); // Ensure TTS state is off
            setTtsIsPaused(false); // Ensure TTS state is off
            audioEl.removeEventListener('canplay', handleCanPlay);
          };
          audioEl.addEventListener('canplay', handleCanPlay);
        }
      } else if (track.type === 'tts' && track.lesson) {
        // Handle Text-to-Speech with improved error handling

        // Clear existing audio if playing
        if (audioRef.current) {
          audioRef.current.pause();
        }
        setIsPlaying(false);

        // Clear existing TTS safely
        if (window.speechSynthesis.speaking) {
          window.speechSynthesis.cancel();
        }
        // Wait a bit for speechSynthesis to fully cancel
        await new Promise(resolve => setTimeout(resolve, 100));

        ttsUtterancesRef.current = [];
        currentTtsSegmentIndexRef.current = 0;
        setTtsIsPaused(false); // Reset TTS pause state

        // Extract lesson content for TTS
        const contentSegments = [
          track.lesson.title ? { type: 'title', text: `Lesson Title: ${track.lesson.title}.` } : null,
          track.lesson.memory_verse ? { type: 'memory_verse', text: `Memory Verse: ${track.lesson.memory_verse}.` } : null,
          track.lesson.introduction ? { type: 'introduction', text: track.lesson.introduction } : null,
          ...[1, 2, 3, 4, 5].map(i => track.lesson[`section_${i}`] && track.lesson[`section_${i}`].trim() ? { type: `section_${i}`, text: track.lesson[`section_${i}`] } : null)
        ].filter(Boolean); // Filter out nulls

        if (contentSegments.length === 0) {
          console.warn("No content available for TTS");
          return;
        }

        const resumeIndex = track.userProgress?.last_tts_segment_index ? track.userProgress.last_tts_segment_index + 1 : 0;
        currentTtsSegmentIndexRef.current = Math.max(0, resumeIndex);

        // Create TTS utterances with better error handling
        const utterances = contentSegments.map((segment, index) => {
          const utterance = new SpeechSynthesisUtterance(segment.text);

          // Set TTS parameters for natural delivery
          utterance.rate = playbackRate;
          utterance.pitch = 1.0;
          utterance.volume = volume; // Use current volume setting

          // Improved event listeners for managing state
          utterance.onstart = () => {
            setIsSpeaking(true);
            setIsPlaying(true);
            setTtsIsPaused(false); // Ensure TTS is not marked as paused when speaking
            currentTtsSegmentIndexRef.current = index;
          };

          utterance.onend = () => {
            // Save progress when a segment ends
            saveProgress({ last_tts_segment_index: index });
            // Check if this is the last utterance
            if (index === ttsUtterancesRef.current.length - 1) {
              setIsSpeaking(false);
              setIsPlaying(false);
              setTtsIsPaused(false); // Reset pause state when done
              currentTtsSegmentIndexRef.current = 0;
            }
          };

          utterance.onerror = (event) => {
            // These are expected events when the user manually stops or changes audio.
            // We should not treat them as errors.
            if (event.error === 'interrupted' || event.error === 'cancelled' || event.error === 'canceled') {
              return;
            }

            // For any other, unexpected errors, log them.
            console.error("An unexpected TTS error occurred:", event.error || event.type);

            // Stop gracefully on unexpected errors.
            setIsSpeaking(false);
            setIsPlaying(false);
            setTtsIsPaused(false); // Reset pause state on error
          };

          return utterance;
        });

        ttsUtterancesRef.current = utterances;

        // Start speaking from the resume index with better error handling
        try {
          if (resumeIndex < utterances.length) {
            // Check if speech synthesis is available and working
            if (!window.speechSynthesis) {
              throw new Error("Speech synthesis not available in this browser");
            }

            // Start with a small delay to ensure previous operations are complete
            setTimeout(() => {
              for (let i = resumeIndex; i < utterances.length; i++) {
                window.speechSynthesis.speak(utterances[i]);
              }
              setIsPlaying(true);
              setIsSpeaking(true);
              setTtsIsPaused(false);
            }, 200);
          }
        } catch (error) {
          console.error("Error starting TTS:", error);
          setIsPlaying(false);
          setIsSpeaking(false);
          setTtsIsPaused(false);
        }

        // For TTS, set simplified duration/time values
        setDuration(0); // Will show indeterminate progress
        setCurrentTime(0);
      }
    } catch (error) {
      console.error("Audio/TTS setup failed:", error.message);
      setIsPlaying(false);
      setIsSpeaking(false);
      setTtsIsPaused(false);
    }
  };

  const togglePlay = async () => {
    if (!currentAudioMetadata) return;

    try {
      if (currentAudioMetadata.type === 'url' && audioRef.current) {
        // Handle pre-recorded audio
        if (isPlaying) {
          audioRef.current.pause();
          setIsPlaying(false);
        } else {
          await audioRef.current.play();
          setIsPlaying(true);
        }
      } else if (currentAudioMetadata.type === 'tts') {
        // Handle TTS with fixed pause/resume logic
        if (!window.speechSynthesis) {
          console.error("Speech synthesis not available");
          return;
        }

        if (isSpeaking && !ttsIsPaused) {
          // Currently speaking and not explicitly paused - pause it
          window.speechSynthesis.pause();
          setTtsIsPaused(true);
          setIsPlaying(false);
        } else if (ttsIsPaused) {
          // Currently paused - resume it
          window.speechSynthesis.resume();
          setTtsIsPaused(false);
          setIsPlaying(true);
        } else {
          // Not currently speaking or paused - start from current segment
          if (ttsUtterancesRef.current.length > 0) {
            const currentIndex = Math.max(0, currentTtsSegmentIndexRef.current);
            if (currentIndex < ttsUtterancesRef.current.length) {
              // Clear any existing speech synthesis before starting a new one
              window.speechSynthesis.cancel();
              await new Promise(resolve => setTimeout(resolve, 100)); // Give it a moment to clear

              for (let i = currentIndex; i < ttsUtterancesRef.current.length; i++) {
                // Re-create utterance to apply current rate/volume if they changed
                const utterance = new SpeechSynthesisUtterance(ttsUtterancesRef.current[i].text);
                utterance.rate = playbackRate;
                utterance.pitch = 1.0;
                utterance.volume = volume;
                utterance.onstart = ttsUtterancesRef.current[i].onstart;
                utterance.onend = ttsUtterancesRef.current[i].onend;
                utterance.onerror = ttsUtterancesRef.current[i].onerror;
                window.speechSynthesis.speak(utterance);
              }
              setIsPlaying(true);
              setIsSpeaking(true);
              setTtsIsPaused(false);
            }
          }
        }
      }
    } catch (error) {
      console.error("Audio/TTS toggle play failed:", error.message);
      setIsPlaying(false);
      setIsSpeaking(false);
      setTtsIsPaused(false); // Reset pause state on error
    }
  };

  const seek = (percentage) => {
    try {
      if (currentAudioMetadata?.type === 'url' && audioRef.current && duration > 0) {
        const newTime = (percentage / 100) * duration;
        audioRef.current.currentTime = newTime;
        setCurrentTime(newTime);
        // Save immediately when seeking for better responsiveness
        saveProgress({ last_audio_position_seconds: newTime });
      }
      // TTS seeking is not supported in this MVP implementation
    } catch (error) {
      console.error("Error seeking audio:", error);
    }
  };

  const skip = (seconds) => {
    if (currentAudioMetadata?.type === 'url' && audioRef.current) {
        const newTime = Math.max(0, Math.min(duration, audioRef.current.currentTime + seconds));
        audioRef.current.currentTime = newTime;
        setCurrentTime(newTime);
        // Save immediately when skipping
        saveProgress({ last_audio_position_seconds: newTime });
    }
    // No-op for TTS as fixed seeking is not directly supported
  };

  const handleSetPlaybackRate = (rate) => {
    setPlaybackRate(rate);
    if (currentAudioMetadata?.type === 'url' && audioRef.current) {
      audioRef.current.playbackRate = rate;
    }
    // For TTS, rate is applied when utterances are created/re-created.
    // If TTS is currently speaking or paused, we need to restart it from the current segment
    // to apply the new rate immediately.
    if (currentAudioMetadata?.type === 'tts' && (isSpeaking || ttsIsPaused)) {
      const currentTrack = {
        ...currentAudioMetadata,
        userProgress: {
          ...currentAudioMetadata.userProgress, // Keep existing userProgress if any
          last_tts_segment_index: Math.max(0, currentTtsSegmentIndexRef.current - 1) // Go back one to re-read current segment
        }
      };
      // Passing currentTrack with last_tts_segment_index will resume from the current segment
      setupAudio(currentTrack);
    }
  };

  const closePlayer = () => {
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current); // Clear pending save

    if (currentAudioMetadata?.type === 'url' && audioRef.current) {
      if (!audioRef.current.paused) {
        saveProgress({ last_audio_position_seconds: audioRef.current.currentTime });
      }
      audioRef.current.pause();
      audioRef.current.src = ''; // Clear source to stop loading/playing
    } else if (currentAudioMetadata?.type === 'tts') {
      if (window.speechSynthesis.speaking || isSpeaking) {
        saveProgress({ last_tts_segment_index: currentTtsSegmentIndexRef.current });
      }
      window.speechSynthesis.cancel();
    }

    setCurrentAudioMetadata(null);
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);

    // Reset TTS state
    ttsUtterancesRef.current = [];
    currentTtsSegmentIndexRef.current = 0;
    setIsSpeaking(false);
    setTtsIsPaused(false); // Ensure this is reset on full close
  };

  const handleSetVolume = (newVolume) => {
    const vol = Math.max(0, Math.min(1, newVolume));
    setVolume(vol);
    if (audioRef.current) {
      audioRef.current.volume = vol;
    }
    // For TTS, if speaking, we must restart to apply the new volume reliably
    if (currentAudioMetadata?.type === 'tts' && (isSpeaking || ttsIsPaused)) {
      if (window.speechSynthesis.speaking || ttsIsPaused) {
        const currentTrack = {
          ...currentAudioMetadata,
          userProgress: {
            ...currentAudioMetadata.userProgress,
            last_tts_segment_index: Math.max(0, currentTtsSegmentIndexRef.current - 1)
          }
        };
        setupAudio(currentTrack);
      }
    }
  };

  const audioProviderValue = {
    currentAudioMetadata,
    isPlaying,
    currentTime,
    duration,
    isSpeaking,
    playbackRate,
    volume,
    setupAudio,
    togglePlay,
    seek, // Kept for progress bar interaction
    skip, // For skip buttons
    setPlaybackRate: handleSetPlaybackRate,
    closePlayer,
    setVolume: handleSetVolume,
  };

  const isAdmin = user?.role === 'admin';
  const isOnStudyPage = location.pathname.includes('/Study') || location.pathname.includes('/study');

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-purple-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  return (
    <AudioContext.Provider value={audioProviderValue}>
    <SidebarProvider>
      <div className="h-screen overflow-hidden flex w-full bg-white">
        {/* Hidden Audio Element */}
        <audio
            ref={audioRef}
            onVolumeChange={() => { if (audioRef.current) setVolume(audioRef.current.volume); }}
            onTimeUpdate={() => {
              if (audioRef.current && currentAudioMetadata?.type === 'url') {
                const current = audioRef.current.currentTime;
                setCurrentTime(current || 0);
                // Save progress periodically, e.g., every 5 seconds
                if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
                saveTimeoutRef.current = setTimeout(() => {
                  saveProgress({ last_audio_position_seconds: current });
                }, 5000); // Save every 5 seconds of playback
              }
            }}
            onLoadedMetadata={() => {
              if (audioRef.current && currentAudioMetadata?.type === 'url') {
                setDuration(audioRef.current.duration || 0);
              }
            }}
            onEnded={() => {
              if (currentAudioMetadata?.type === 'url') {
                setIsPlaying(false);
                saveProgress({ last_audio_position_seconds: 0 }); // Reset progress on end
              }
            }}
            onError={(e) => {
              console.error("Audio error:", e);
              if (currentAudioMetadata?.type === 'url') {
                setIsPlaying(false);
                // The currentAudioMetadata itself should persist so the player remains visible
                // but no longer playing.
              }
            }}
        />

        <Sidebar className="border-r sidebar-shadow sidebar-backdrop hidden lg:flex bg-slate-50 border-slate-200">
          <SidebarHeader className="border-b p-6 border-slate-200">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center shadow-lg bg-blue-600">
                <BookOpen className="w-6 h-6 text-white" />
              </div>
              <div>
                <h2 className="font-bold text-xl text-slate-800">STS Companion</h2>
                <p className="text-xs font-medium text-slate-600">Search the Scriptures</p>
              </div>
            </div>
          </SidebarHeader>

          <SidebarContent className="p-3">
            {isAdmin && (
              <SidebarGroup>
                <SidebarGroupLabel className="text-xs font-semibold uppercase tracking-wider px-3 py-3 text-slate-600">
                  Administration
                </SidebarGroupLabel>
                <SidebarGroupContent>
                  <SidebarMenu>
                    {adminItems.map((item) => (
                      <SidebarMenuItem key={item.title}>
                        <SidebarMenuButton
                          asChild
                          className={`hover:text-white transition-all duration-300 rounded-lg mb-1 font-medium ${
                            location.pathname === item.url ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <Link to={item.url} className="flex items-center gap-3 px-4 py-2.5">
                            <item.icon className="w-5 h-5" />
                            <span>{item.title}</span>
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    ))}
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            )}
          </SidebarContent>
        </Sidebar>

        <main className="flex-1 flex flex-col w-full">
          <header className="sticky top-0 bg-white/95 backdrop-blur-lg px-4 py-3 z-30 border-b border-slate-200">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                 <SidebarTrigger className="p-2 rounded-lg transition-colors duration-200 lg:hidden hover:bg-slate-100" />
                 <h1 className="text-xl font-bold text-slate-800">STS Companion</h1>
              </div>

              {user && (
                 <Link to={createPageUrl("Profile")}>
                    <div className="text-white w-8 h-8 rounded-full flex items-center justify-center shadow-md hover:scale-105 transition-transform bg-blue-600">
                        <span className="text-white font-semibold text-sm">
                        {user.full_name?.[0]?.toUpperCase() || 'U'}
                        </span>
                    </div>
                 </Link>
              )}
            </div>
          </header>

          <div className={`flex-1 overflow-y-auto ${user && currentAudioMetadata && isOnStudyPage ? 'pb-36' : 'pb-16'} lg:pb-0`}>
            {children}
          </div>

          {/* Mobile Navigation */}
          {user && <BottomTabBar user={user} />}

          {/* Persistent Mini Audio Player - Only show on Study page */}
          {user && currentAudioMetadata && isOnStudyPage && (
            <div className="fixed bottom-16 left-0 right-0 bg-slate-800 text-white shadow-lg z-40 lg:hidden">
              <div className="bg-slate-700 h-1">
                <div
                  className="h-full bg-blue-500"
                  style={{
                    width: currentAudioMetadata.type === 'tts'
                      ? (isSpeaking ? '100%' : '0%' ) // For TTS, show full bar if speaking, else empty
                      : `${duration > 0 ? (currentTime / duration) * 100 : 0}%`,
                    transition: currentAudioMetadata.type === 'tts' ? 'width 0.5s linear' : 'none' // Add transition for TTS visual
                  }}
                />
              </div>
              <div className="flex items-center justify-between p-2">
                <div className="flex items-center gap-3 min-w-0">
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={togglePlay}
                      className="rounded-full w-10 h-10 hover:bg-slate-700"
                    >
                      {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                    </Button>
                    <div className="flex flex-col min-w-0">
                        <p className="text-sm font-semibold truncate">{currentAudioMetadata.title || 'Lesson Audio'}</p>
                        <p className="text-xs text-slate-400">
                          {currentAudioMetadata.type === 'tts'
                            ? (isSpeaking ? 'Speaking...' : ttsIsPaused ? 'Paused' : 'Text-to-Speech')
                            : `${Math.floor(currentTime / 60)}:${Math.floor(currentTime % 60).toString().padStart(2, '0')} / ${Math.floor(duration / 60)}:${Math.floor(duration % 60).toString().padStart(2, '0')}`
                          }
                        </p>
                    </div>
                </div>
                <div className="flex items-center">
                    {currentAudioMetadata.type === 'url' && (
                      <>
                        <Button size="icon" variant="ghost" onClick={() => skip(-10)} className="rounded-full w-10 h-10 hover:bg-slate-700"><SkipBack className="w-5 h-5" /></Button>
                        <Button size="icon" variant="ghost" onClick={() => skip(10)} className="rounded-full w-10 h-10 hover:bg-slate-700"><SkipForward className="w-5 h-5" /></Button>
                      </>
                    )}
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                         <Button size="icon" variant="ghost" className="rounded-full w-10 h-10 hover:bg-slate-700">
                          {volume > 0 ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
                         </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent side="top" align="end" className="bg-slate-700 text-white border-slate-600 p-2">
                         <input
                            type="range"
                            min="0"
                            max="1"
                            step="0.01"
                            value={volume}
                            onChange={(e) => handleSetVolume(parseFloat(e.target.value))}
                            className="w-full h-2 rounded-lg appearance-none cursor-pointer bg-slate-600 accent-blue-500"
                          />
                      </DropdownMenuContent>
                    </DropdownMenu>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                         <Button size="icon" variant="ghost" className="rounded-full w-10 h-10 hover:bg-slate-700">
                          <Gauge className="w-5 h-5" />
                         </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent side="top" align="end" className="bg-slate-700 text-white border-slate-600">
                         {[0.75, 1, 1.25, 1.5, 2].map(rate => (
                          <DropdownMenuItem
                            key={rate}
                            onSelect={() => handleSetPlaybackRate(rate)}
                            className={`cursor-pointer ${rate === playbackRate ? 'bg-slate-600' : 'hover:bg-slate-500'}`}
                          >
                            {rate}x {rate === playbackRate && ' (current)'}
                          </DropdownMenuItem>
                        ))}
                      </DropdownMenuContent>
                    </DropdownMenu>
                    <Button
                        size="icon"
                        variant="ghost"
                        onClick={closePlayer}
                        className="rounded-full w-10 h-10 hover:bg-slate-700"
                    >
                        <X className="w-5 h-5" />
                    </Button>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </SidebarProvider>
    </AudioContext.Provider>
  );
}