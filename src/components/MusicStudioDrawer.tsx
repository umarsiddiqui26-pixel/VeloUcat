import React, { useEffect, useRef, useState } from "react";
import {
  X,
  Play,
  Pause,
  Upload,
  Music,
  Volume2,
  Trash2,
  Waves,
} from "lucide-react";

interface LocalTrack {
  id: string;
  name: string;
  url: string;
}

interface MusicStudioDrawerProps {
  open: boolean;
  onClose: () => void;
  onAudioActiveChange?: (active: boolean) => void;
}

const SPOTIFY_PRESETS = [
  {
    label: "Lo-Fi Beats Study",
    embedUrl: "https://open.spotify.com/embed/playlist/37i9dQZF1DWWQRwui0ExPn?utm_source=generator",
  },
  {
    label: "Deep Focus Instrumental",
    embedUrl: "https://open.spotify.com/embed/playlist/37i9dQZF1DWZeKCadgRdKQ?utm_source=generator",
  },
  {
    label: "Peaceful Piano",
    embedUrl: "https://open.spotify.com/embed/playlist/37i9dQZF1DX4sWSpwq3LiO?utm_source=generator",
  },
];

function parseSpotifyToEmbed(input: string): string | null {
  const trimmed = input.trim();
  const match = trimmed.match(
    /open\.spotify\.com\/(?:embed\/)?(track|album|playlist|episode|show)\/([a-zA-Z0-9]+)/
  );
  if (!match) return null;
  return `https://open.spotify.com/embed/${match[1]}/${match[2]}?utm_source=generator`;
}

export const MusicStudioDrawer: React.FC<MusicStudioDrawerProps> = ({
  open,
  onClose,
  onAudioActiveChange,
}) => {
  const [tab, setTab] = useState<"local" | "spotify" | "synth">("local");
  const [spotifyInput, setSpotifyInput] = useState("");
  const [spotifyEmbed, setSpotifyEmbed] = useState(SPOTIFY_PRESETS[0].embedUrl);
  const [spotifyError, setSpotifyError] = useState("");

  const [tracks, setTracks] = useState<LocalTrack[]>([]);
  const [activeTrackId, setActiveTrackId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.6);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Built-in Web Audio Focus Noise Synth
  const [synthMode, setSynthMode] = useState<"off" | "brown" | "alpha">("off");
  const synthCtxRef = useRef<AudioContext | null>(null);
  const synthGainRef = useRef<GainNode | null>(null);

  const activeTrack = tracks.find((t) => t.id === activeTrackId) || null;

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
    }
    if (synthGainRef.current) {
      synthGainRef.current.gain.value = volume * 0.25;
    }
  }, [volume]);

  useEffect(() => {
    onAudioActiveChange?.(isPlaying || synthMode !== "off");
  }, [isPlaying, synthMode, onAudioActiveChange]);

  const handleUploadFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const added: LocalTrack[] = [];
    Array.from(files).forEach((f) => {
      if (f.type.startsWith("audio/") || /\.(mp3|wav|ogg|m4a|flac)$/i.test(f.name)) {
        added.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          name: f.name.replace(/\.[^.]+$/, ""),
          url: URL.createObjectURL(f),
        });
      }
    });
    if (added.length > 0) {
      setTracks((prev) => [...prev, ...added]);
      if (!activeTrackId) {
        setActiveTrackId(added[0].id);
      }
    }
  };

  const togglePlayLocal = () => {
    if (!audioRef.current || !activeTrack) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
    }
  };

  const selectTrack = (track: LocalTrack) => {
    setActiveTrackId(track.id);
    setTimeout(() => {
      if (audioRef.current) {
        audioRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
      }
    }, 60);
  };

  const stopSynth = () => {
    if (synthCtxRef.current) {
      synthCtxRef.current.close().catch(() => {});
      synthCtxRef.current = null;
      synthGainRef.current = null;
    }
    setSynthMode("off");
  };

  const startSynth = (mode: "brown" | "alpha") => {
    stopSynth();
    const ctx = new AudioContext();
    const gain = ctx.createGain();
    gain.gain.value = volume * 0.25;
    gain.connect(ctx.destination);

    if (mode === "brown") {
      // Smooth warm brown noise for deep reading focus
      const bufferSize = ctx.sampleRate * 3;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = data[i];
        data[i] *= 3.0;
      }
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      src.connect(gain);
      src.start();
    } else {
      // Gentle 200Hz / 210Hz binaural alpha drone
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      osc1.type = "sine";
      osc2.type = "sine";
      osc1.frequency.value = 180;
      osc2.frequency.value = 190;
      osc1.connect(gain);
      osc2.connect(gain);
      osc1.start();
      osc2.start();
    }

    synthCtxRef.current = ctx;
    synthGainRef.current = gain;
    setSynthMode(mode);
  };

  // Hidden persistent <audio> element stays mounted even when drawer is closed!
  return (
    <>
      <audio
        ref={audioRef}
        src={activeTrack?.url}
        loop
        onEnded={() => setIsPlaying(false)}
      />

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Music className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Background Study Audio Studio
                </h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => setTab("local")}
                  className={`py-2 text-xs font-semibold rounded-lg transition-colors ${
                    tab === "local"
                      ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm"
                      : "text-slate-600 dark:text-slate-400"
                  }`}
                >
                  My Audio Files
                </button>
                <button
                  type="button"
                  onClick={() => setTab("spotify")}
                  className={`py-2 text-xs font-semibold rounded-lg transition-colors ${
                    tab === "spotify"
                      ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm"
                      : "text-slate-600 dark:text-slate-400"
                  }`}
                >
                  Spotify Player
                </button>
                <button
                  type="button"
                  onClick={() => setTab("synth")}
                  className={`py-2 text-xs font-semibold rounded-lg transition-colors ${
                    tab === "synth"
                      ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm"
                      : "text-slate-600 dark:text-slate-400"
                  }`}
                >
                  Focus Synth
                </button>
              </div>

              {tab === "local" && (
                <div className="space-y-3">
                  <label className="flex flex-col items-center justify-center gap-2 p-5 border border-dashed border-slate-300 dark:border-slate-700 rounded-xl cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-950 transition-colors">
                    <Upload className="w-5 h-5 text-sky-600 dark:text-sky-400" />
                    <span className="text-xs font-medium text-slate-700 dark:text-slate-300 text-center">
                      Upload downloaded MP3 / WAV / M4A files from your device
                    </span>
                    <input
                      type="file"
                      accept="audio/*"
                      multiple
                      className="hidden"
                      onChange={(e) => handleUploadFiles(e.target.files)}
                    />
                  </label>

                  {tracks.length > 0 ? (
                    <div className="space-y-2 max-h-48 overflow-y-auto">
                      {tracks.map((tr) => {
                        const isActive = tr.id === activeTrackId;
                        return (
                          <div
                            key={tr.id}
                            className={`flex items-center justify-between px-3 py-2 rounded-lg border ${
                              isActive
                                ? "bg-sky-50 dark:bg-sky-950/40 border-sky-300 dark:border-sky-800"
                                : "bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800"
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => selectTrack(tr)}
                              className="text-left text-xs font-medium text-slate-800 dark:text-slate-200 truncate flex-1 pr-2"
                            >
                              {tr.name}
                            </button>
                            <div className="flex items-center gap-1.5">
                              {isActive && (
                                <button
                                  type="button"
                                  onClick={togglePlayLocal}
                                  className="p-1.5 rounded-lg bg-sky-600 text-white hover:bg-sky-700"
                                >
                                  {isPlaying ? (
                                    <Pause className="w-3.5 h-3.5" />
                                  ) : (
                                    <Play className="w-3.5 h-3.5" />
                                  )}
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  if (isActive) {
                                    audioRef.current?.pause();
                                    setIsPlaying(false);
                                    setActiveTrackId(null);
                                  }
                                  setTracks((prev) => prev.filter((x) => x.id !== tr.id));
                                }}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 dark:text-slate-400 text-center py-2">
                      Audio keeps playing smoothly in the background across Exam, Drill, Car Game, and Reel modes.
                    </p>
                  )}
                </div>
              )}

              {tab === "spotify" && (
                <div className="space-y-3">
                  <div className="flex gap-2">
                    <input
                      type="url"
                      value={spotifyInput}
                      onChange={(e) => setSpotifyInput(e.target.value)}
                      placeholder="Paste any Spotify playlist, album, or track link..."
                      className="flex-1 text-xs px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const parsed = parseSpotifyToEmbed(spotifyInput);
                        if (!parsed) {
                          setSpotifyError("Paste a valid open.spotify.com link.");
                        } else {
                          setSpotifyError("");
                          setSpotifyEmbed(parsed);
                        }
                      }}
                      className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 shrink-0"
                    >
                      Load
                    </button>
                  </div>
                  {spotifyError && <p className="text-xs text-rose-500">{spotifyError}</p>}

                  <div className="flex flex-wrap gap-1.5">
                    {SPOTIFY_PRESETS.map((p) => (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => setSpotifyEmbed(p.embedUrl)}
                        className={`px-2.5 py-1 rounded-md text-xs font-medium border ${
                          spotifyEmbed === p.embedUrl
                            ? "bg-emerald-600 text-white border-emerald-600"
                            : "bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800"
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>

                  <iframe
                    title="Spotify Study Player"
                    src={spotifyEmbed}
                    width="100%"
                    height="152"
                    allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                    loading="lazy"
                    className="rounded-xl border border-slate-200 dark:border-slate-800"
                  />
                </div>
              )}

              {tab === "synth" && (
                <div className="space-y-3">
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Zero-distraction procedural audio generated locally in your browser—works offline during exams.
                  </p>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        synthMode === "brown" ? stopSynth() : startSynth("brown")
                      }
                      className={`p-3 rounded-xl border text-left transition-colors ${
                        synthMode === "brown"
                          ? "bg-sky-600 text-white border-sky-600"
                          : "bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-800"
                      }`}
                    >
                      <div className="flex items-center gap-2 text-xs font-semibold">
                        <Waves className="w-4 h-4" />
                        <span>Warm Brown Rain</span>
                      </div>
                      <p className="text-[11px] opacity-80 mt-1">
                        {synthMode === "brown" ? "Playing now — click to stop" : "Masks room noise"}
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        synthMode === "alpha" ? stopSynth() : startSynth("alpha")
                      }
                      className={`p-3 rounded-xl border text-left transition-colors ${
                        synthMode === "alpha"
                          ? "bg-sky-600 text-white border-sky-600"
                          : "bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-800"
                      }`}
                    >
                      <div className="flex items-center gap-2 text-xs font-semibold">
                        <Waves className="w-4 h-4" />
                        <span>Alpha 10 Hz Focus</span>
                      </div>
                      <p className="text-[11px] opacity-80 mt-1">
                        {synthMode === "alpha" ? "Playing now — click to stop" : "Calm steady tone"}
                      </p>
                    </button>
                  </div>
                </div>
              )}

              <div className="flex items-center gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                <Volume2 className="w-4 h-4 text-slate-500 shrink-0" />
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={volume}
                  onChange={(e) => setVolume(parseFloat(e.target.value))}
                  className="flex-1 accent-sky-600"
                />
                <span className="font-mono text-xs text-slate-500 w-10 text-right">
                  {Math.round(volume * 100)}%
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
