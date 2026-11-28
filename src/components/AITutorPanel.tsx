import React, { useEffect, useRef, useState } from "react";
import {
  Send,
  Mic,
  MicOff,
  Volume2,
  Sparkles,
  Plus,
  Phone,
  PhoneOff,
  Loader2,
  MessageSquare,
  Shapes,
} from "lucide-react";
import { ChatMessageItem, ChatThreadItem, ChatTopic, UCATQuestion } from "../types/ucat";
import { sanitizeSvg } from "../lib/sanitizeSvg";
import { safeFetchJson } from "../lib/safeFetchJson";
import {
  addFirestoreChatMessage,
  createFirestoreChatThread,
  fetchFirestoreChatMessages,
  fetchFirestoreChatThreads,
} from "../lib/firebase";

interface AITutorPanelProps {
  userUid: string | null;
  activeQuestion?: UCATQuestion | null;
  seededPrompt?: string | null;
  onClearSeededPrompt?: () => void;
  embedded?: boolean;
}

const TOPICS: ChatTopic[] = ["VR", "DM", "QR", "SJT", "STRATEGY", "GENERAL"];
const LOCAL_STORAGE_KEY = "veloucat_chat_threads_v1";

function formatQuestionContext(q: UCATQuestion): string {
  const opts = q.options
    ? q.options.map((o, i) => `${i + 1}. ${o}`).join("\n")
    : q.statements
    ? q.statements.map((s, i) => `S${i + 1}: ${s.text} (Answer: ${s.answer})`).join("\n")
    : "";
  return [
    `Subtest: ${q.subtest}`,
    q.passageTitle ? `Title: ${q.passageTitle}` : "",
    `Stimulus: ${q.stimulus}`,
    q.table
      ? `Table (${q.table.title}): ${q.table.headers.join(" | ")} -> ${q.table.rows
          .map((r) => r.join(" | "))
          .join("; ")}`
      : "",
    `Prompt: ${q.prompt}`,
    opts ? `Choices:\n${opts}` : "",
    `Official Explanation: ${q.explanation}`,
    `Trap Note: ${q.trapNote}`,
  ]
    .filter(Boolean)
    .join("\n");
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToInt16(base64: string): Int16Array {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Int16Array(bytes.buffer);
}

export const AITutorPanel: React.FC<AITutorPanelProps> = ({
  userUid,
  activeQuestion = null,
  seededPrompt = null,
  onClearSeededPrompt,
  embedded = false,
}) => {
  const [selectedTopic, setSelectedTopic] = useState<ChatTopic>(
    activeQuestion ? activeQuestion.subtest : "GENERAL"
  );
  const [threads, setThreads] = useState<ChatThreadItem[]>([]);
  const [activeThreadId, setActiveThreadId] = useState<string>("");
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Voice recording for /api/ai/transcribe
  const [recording, setRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  // TTS audio playback
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const ttsAudioRef = useRef<HTMLAudioElement | null>(null);

  // Live API WebSocket voice tutor
  const [liveActive, setLiveActive] = useState(false);
  const [liveStatus, setLiveStatus] = useState("");
  const liveWsRef = useRef<WebSocket | null>(null);
  const micCtxRef = useRef<AudioContext | null>(null);
  const playCtxRef = useRef<AudioContext | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const activeSourcesRef = useRef<AudioBufferSourceNode[]>([]);
  const micStreamRef = useRef<MediaStream | null>(null);

  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  // Load persisted threads (Firestore when signed in, localStorage fallback)
  useEffect(() => {
    let cancelled = false;
    async function loadThreads() {
      if (userUid) {
        try {
          const remoteThreads = await fetchFirestoreChatThreads(userUid);
          if (cancelled) return;
          if (remoteThreads.length > 0) {
            const hydrated: ChatThreadItem[] = await Promise.all(
              remoteThreads.map(async (t: any) => {
                const msgs = await fetchFirestoreChatMessages(userUid, t.id);
                return {
                  id: t.id,
                  title: t.title || "UCAT Study Thread",
                  topic: (t.topic as ChatTopic) || "GENERAL",
                  questionRef: t.questionRef || undefined,
                  updatedAt: Date.now(),
                  messages: msgs.map((m: any) => ({
                    id: m.id,
                    role: m.role,
                    text: m.text,
                    svgDiagram: m.svgDiagram ? sanitizeSvg(m.svgDiagram) : undefined,
                    createdAt: Date.now(),
                  })),
                };
              })
            );
            if (!cancelled) {
              setThreads(hydrated);
              setActiveThreadId(hydrated[0].id);
            }
            return;
          }
        } catch (err) {
          console.error("Failed loading Firestore threads:", err);
        }
      }

      // Guest or empty initial thread
      try {
        const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as ChatThreadItem[];
          if (Array.isArray(parsed) && parsed.length > 0 && !cancelled) {
            setThreads(parsed);
            setActiveThreadId(parsed[0].id);
            return;
          }
        }
      } catch {
        // ignore storage errors
      }

      if (!cancelled) {
        const starter: ChatThreadItem = {
          id: `local-${Date.now()}`,
          title: "UCAT Strategy & Logic Coaching",
          topic: activeQuestion ? activeQuestion.subtest : "GENERAL",
          updatedAt: Date.now(),
          messages: [
            {
              id: "welcome-1",
              role: "model",
              text: "Ready when you are. Ask about any VR passage trap, DM 5-statement syllogism, QR tax/percentage shortcut, or SJT Band 1 principle — or tap Visual Diagram for an annotated chart.",
              createdAt: Date.now(),
            },
          ],
        };
        setThreads([starter]);
        setActiveThreadId(starter.id);
      }
    }
    loadThreads();
    return () => {
      cancelled = true;
    };
  }, [userUid]);

  // Persist guest threads locally
  useEffect(() => {
    if (!userUid && threads.length > 0) {
      try {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(threads.slice(0, 20)));
      } catch {
        // ignore storage quota
      }
    }
  }, [threads, userUid]);

  // Sync topic when activeQuestion changes in embedded Live Practice
  useEffect(() => {
    if (activeQuestion) {
      setSelectedTopic(activeQuestion.subtest);
    }
  }, [activeQuestion]);

  // Handle deep-linked question prompt from Exam/Drill Mistake Autopsy
  useEffect(() => {
    if (seededPrompt && seededPrompt.trim().length > 0) {
      setInput(seededPrompt);
      onClearSeededPrompt?.();
    }
  }, [seededPrompt, onClearSeededPrompt]);

  const activeThread =
    threads.find((t) => t.id === activeThreadId) || threads[0] || null;

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeThread?.messages.length, loading]);

  // Clean up Live WebSocket & audio contexts on unmount
  useEffect(() => {
    return () => {
      stopLiveVoice();
      ttsAudioRef.current?.pause();
    };
  }, []);

  const createNewThread = async (topicOverride?: ChatTopic) => {
    const topic = topicOverride || selectedTopic;
    const title = `${topic} Practice Thread`;
    let newId = `local-${Date.now()}`;

    if (userUid) {
      try {
        newId = await createFirestoreChatThread(
          userUid,
          title,
          topic,
          activeQuestion?.id || ""
        );
      } catch (err) {
        console.error(err);
      }
    }

    const newThread: ChatThreadItem = {
      id: newId,
      title,
      topic,
      questionRef: activeQuestion?.id,
      updatedAt: Date.now(),
      messages: [
        {
          id: `init-${Date.now()}`,
          role: "model",
          text: `New ${topic} study thread opened. Paste a question, record by voice, or ask for a step-by-step shortcut.`,
          createdAt: Date.now(),
        },
      ],
    };

    setThreads((prev) => [newThread, ...prev]);
    setActiveThreadId(newId);
    setSelectedTopic(topic);
  };

  const sendMessage = async (requestDiagram = false, overrideText?: string) => {
    const textToSend = (overrideText ?? input).trim();
    if (!textToSend && !requestDiagram) return;
    if (loading) return;

    const effectiveText =
      textToSend ||
      (activeQuestion
        ? "Walk me through this question and draw a clean visual diagram of the logic."
        : "Draw a visual UCAT strategy diagram for this topic.");

    let targetThread = activeThread;
    if (!targetThread) {
      await createNewThread();
      return;
    }

    const userMsg: ChatMessageItem = {
      id: `u-${Date.now()}`,
      role: "user",
      text: effectiveText,
      createdAt: Date.now(),
    };

    const nextMessages = [...targetThread.messages, userMsg];
    setThreads((prev) =>
      prev.map((t) =>
        t.id === targetThread!.id
          ? {
              ...t,
              title:
                t.messages.length <= 1
                  ? effectiveText.slice(0, 46)
                  : t.title,
              messages: nextMessages,
              updatedAt: Date.now(),
            }
          : t
      )
    );
    if (!overrideText) setInput("");
    setErrorMsg("");
    setLoading(true);

    if (userUid && !targetThread.id.startsWith("local-")) {
      addFirestoreChatMessage(userUid, targetThread.id, "user", effectiveText).catch(
        console.error
      );
    }

    try {
      const { ok, data } = await safeFetchJson<{
        text?: string;
        svgDiagram?: string;
      }>("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: nextMessages.map((m) => ({ role: m.role, text: m.text })),
          questionContext: activeQuestion ? formatQuestionContext(activeQuestion) : undefined,
          requestDiagram,
          topic: targetThread.topic,
        }),
      });

      if (!ok) {
        throw new Error(data.error || "Failed to reach VeloUCAT Tutor.");
      }

      const safeSvg = data.svgDiagram ? sanitizeSvg(data.svgDiagram) : undefined;
      const modelMsg: ChatMessageItem = {
        id: `m-${Date.now()}`,
        role: "model",
        text: data.text || "Here is the breakdown.",
        svgDiagram: safeSvg || undefined,
        createdAt: Date.now(),
      };

      setThreads((prev) =>
        prev.map((t) =>
          t.id === targetThread!.id
            ? { ...t, messages: [...t.messages, modelMsg], updatedAt: Date.now() }
            : t
        )
      );

      if (userUid && !targetThread.id.startsWith("local-")) {
        addFirestoreChatMessage(
          userUid,
          targetThread.id,
          "model",
          modelMsg.text,
          modelMsg.svgDiagram
        ).catch(console.error);
      }
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not reach Gemini AI Tutor."
      );
    } finally {
      setLoading(false);
    }
  };

  // Voice-to-Text recording
  const toggleRecording = async () => {
    if (recording) {
      mediaRecorderRef.current?.stop();
      setRecording(false);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(audioChunksRef.current, { type: "audio/webm" });
        const buffer = await blob.arrayBuffer();
        const base64 = arrayBufferToBase64(buffer);
        try {
          const { data } = await safeFetchJson<{ transcript?: string }>(
            "/api/ai/transcribe",
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ audioBase64: base64, mimeType: blob.type || "audio/webm" }),
            }
          );
          const transcript = data.transcript;
          if (transcript) {
            setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
          } else if (data.error) {
            setErrorMsg(data.error);
          }
        } catch (err) {
          setErrorMsg(err instanceof Error ? err.message : "Voice transcription failed.");
        }
      };
      recorder.start();
      mediaRecorderRef.current = recorder;
      setRecording(true);
    } catch {
      setErrorMsg("Microphone permission is needed for voice input.");
    }
  };

  // Read Aloud TTS
  const playTTS = async (msgId: string, text: string) => {
    if (speakingId === msgId) {
      ttsAudioRef.current?.pause();
      setSpeakingId(null);
      return;
    }
    setSpeakingId(msgId);
    try {
      const { ok, data } = await safeFetchJson<{ audioUrl?: string }>("/api/ai/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      if (!ok || !data.audioUrl) {
        setSpeakingId(null);
        setErrorMsg(data.error || "Voice playback unavailable.");
        return;
      }
      ttsAudioRef.current?.pause();
      const audio = new Audio(data.audioUrl);
      audio.onended = () => setSpeakingId(null);
      audio.onerror = () => setSpeakingId(null);
      ttsAudioRef.current = audio;
      await audio.play();
    } catch {
      setSpeakingId(null);
    }
  };

  // Live API WebSocket Voice Call
  const stopLiveVoice = () => {
    setLiveActive(false);
    setLiveStatus("");
    try {
      liveWsRef.current?.close();
    } catch {
      // ignore
    }
    liveWsRef.current = null;

    micStreamRef.current?.getTracks().forEach((t) => t.stop());
    micStreamRef.current = null;

    micCtxRef.current?.close().catch(() => {});
    micCtxRef.current = null;

    activeSourcesRef.current.forEach((s) => {
      try {
        s.stop();
      } catch {
        // ignore
      }
    });
    activeSourcesRef.current = [];

    playCtxRef.current?.close().catch(() => {});
    playCtxRef.current = null;
  };

  const startLiveVoice = async () => {
    if (liveActive) {
      stopLiveVoice();
      return;
    }

    setErrorMsg("");
    setLiveStatus("Connecting live tutor...");

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { sampleRate: 16000, channelCount: 1 },
      });
      micStreamRef.current = stream;

      const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      const configuredWsUrl = (import.meta.env.VITE_LIVE_WS_URL || "").trim();
      const wsUrl = configuredWsUrl || `${protocol}//${window.location.host}/api/live`;
      const ws = new WebSocket(wsUrl);
      liveWsRef.current = ws;

      const playCtx = new AudioContext({ sampleRate: 24000 });
      await playCtx.resume().catch(() => {});
      playCtxRef.current = playCtx;
      nextStartTimeRef.current = playCtx.currentTime;

      let openedOnce = false;
      ws.onopen = async () => {
        openedOnce = true;
        setLiveActive(true);
        setLiveStatus("Connecting Gemini Live voice...");

        if (activeQuestion) {
          ws.send(
            JSON.stringify({
              text: `I am practicing this UCAT question right now:\n${formatQuestionContext(
                activeQuestion
              )}`,
            })
          );
        }

        const micCtx = new AudioContext({ sampleRate: 16000 });
        await micCtx.resume().catch(() => {});
        micCtxRef.current = micCtx;
        const source = micCtx.createMediaStreamSource(stream);
        const processor = micCtx.createScriptProcessor(4096, 1, 1);
        const silentGain = micCtx.createGain();
        silentGain.gain.value = 0;

        processor.onaudioprocess = (e) => {
          if (ws.readyState !== WebSocket.OPEN) return;
          const input = e.inputBuffer.getChannelData(0);
          const ratio = micCtx.sampleRate / 16000;
          const targetLen =
            ratio === 1 ? input.length : Math.max(1, Math.floor(input.length / ratio));
          const int16 = new Int16Array(targetLen);
          for (let i = 0; i < targetLen; i++) {
            const sample = ratio === 1 ? input[i] : input[Math.floor(i * ratio)];
            const clamped = Math.max(-1, Math.min(1, sample));
            int16[i] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
          }
          ws.send(JSON.stringify({ audio: arrayBufferToBase64(int16.buffer) }));
        };

        source.connect(processor);
        processor.connect(silentGain);
        silentGain.connect(micCtx.destination);
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.ready) {
            setLiveStatus("Live voice connected — speak naturally");
          }
          if (msg.error) {
            setErrorMsg(msg.error);
            stopLiveVoice();
            return;
          }
          if (msg.closed) {
            stopLiveVoice();
            return;
          }
          if (msg.interrupted) {
            activeSourcesRef.current.forEach((s) => {
              try {
                s.stop();
              } catch {
                // ignore
              }
            });
            activeSourcesRef.current = [];
            if (playCtxRef.current) {
              nextStartTimeRef.current = playCtxRef.current.currentTime;
            }
          }
          if (msg.audio && playCtxRef.current) {
            const pcm16 = base64ToInt16(msg.audio);
            const float32 = new Float32Array(pcm16.length);
            for (let i = 0; i < pcm16.length; i++) {
              float32[i] = pcm16[i] / 32768;
            }
            const audioBuffer = playCtxRef.current.createBuffer(1, float32.length, 24000);
            audioBuffer.copyToChannel(float32, 0);
            const src = playCtxRef.current.createBufferSource();
            src.buffer = audioBuffer;
            src.connect(playCtxRef.current.destination);
            const startAt = Math.max(
              playCtxRef.current.currentTime,
              nextStartTimeRef.current
            );
            src.start(startAt);
            nextStartTimeRef.current = startAt + audioBuffer.duration;
            activeSourcesRef.current.push(src);
          }
        } catch {
          // ignore parse noise
        }
      };

      ws.onerror = () => {
        if (!openedOnce) {
          setErrorMsg(
            "Real-time Live Voice requires a WebSocket server (not supported on Vercel serverless). Use the Mic button to speak and Listen button for audio."
          );
        }
        stopLiveVoice();
      };

      ws.onclose = () => {
        if (!openedOnce) {
          setErrorMsg(
            "Real-time Live Voice WebSocket unavailable on this host. Use the Mic button + Listen button for voice tutoring."
          );
        }
        stopLiveVoice();
      };
    } catch {
      setErrorMsg("Could not access microphone for live voice tutor.");
      stopLiveVoice();
    }
  };

  const visibleThreads = threads.filter(
    (t) => selectedTopic === "GENERAL" || t.topic === selectedTopic
  );

  return (
    <div
      className={`flex ${
        embedded ? "h-[600px]" : "min-h-[640px]"
      } bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm`}
    >
      {/* Left Sidebar in full Tutor Hub view */}
      {!embedded && (
        <aside className="hidden md:flex w-64 shrink-0 flex-col border-r border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60">
          <div className="p-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Topic Threads
            </span>
            <button
              type="button"
              onClick={() => createNewThread()}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-sky-600 hover:bg-sky-700 text-white text-xs font-medium transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              New
            </button>
          </div>

          <div className="p-2.5 grid grid-cols-3 gap-1 border-b border-slate-200 dark:border-slate-800">
            {TOPICS.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setSelectedTopic(t)}
                className={`px-2 py-1 rounded text-[11px] font-semibold transition-colors ${
                  selectedTopic === t
                    ? "bg-sky-600 text-white"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800"
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {(visibleThreads.length > 0 ? visibleThreads : threads).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveThreadId(t.id)}
                className={`w-full text-left px-3 py-2.5 rounded-lg transition-colors flex items-start gap-2 ${
                  activeThread?.id === t.id
                    ? "bg-sky-50 dark:bg-sky-950/50 text-sky-900 dark:text-sky-100 border border-sky-200 dark:border-sky-800"
                    : "text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900"
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5 mt-0.5 shrink-0 text-slate-400" />
                <div className="min-w-0">
                  <div className="text-xs font-medium truncate">{t.title}</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {t.topic} · {t.messages.length} msgs
                  </div>
                </div>
              </button>
            ))}
          </div>
        </aside>
      )}

      {/* Main Conversation Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header Bar */}
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 bg-slate-50/70 dark:bg-slate-900">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                {embedded ? "Live Gemini Question Tutor" : activeThread?.title || "Gemini UCAT Tutor"}
              </h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {activeQuestion
                ? `Synced to ${activeQuestion.subtest} · ${activeQuestion.passageTitle || activeQuestion.id}`
                : "Post-2025 VR, DM, QR & SJT logic coach · Free SVG visual diagrams"}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={startLiveVoice}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                liveActive
                  ? "bg-rose-600 hover:bg-rose-700 text-white"
                  : "bg-emerald-600 hover:bg-emerald-700 text-white"
              }`}
            >
              {liveActive ? (
                <>
                  <PhoneOff className="w-3.5 h-3.5" />
                  End Call
                </>
              ) : (
                <>
                  <Phone className="w-3.5 h-3.5" />
                  Live Voice
                </>
              )}
            </button>
            {embedded && (
              <button
                type="button"
                onClick={() => createNewThread()}
                title="Start fresh thread"
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Plus className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {liveStatus && (
          <div className="px-4 py-2 bg-emerald-50 dark:bg-emerald-950/40 border-b border-emerald-200 dark:border-emerald-900 text-xs text-emerald-800 dark:text-emerald-200 flex items-center justify-between">
            <span>{liveStatus}</span>
            <button
              type="button"
              onClick={stopLiveVoice}
              className="font-semibold underline"
            >
              Hang up
            </button>
          </div>
        )}

        {/* Messages Feed */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {activeThread?.messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${
                msg.role === "user" ? "items-end" : "items-start"
              }`}
            >
              <div
                className={`max-w-[90%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                  msg.role === "user"
                    ? "bg-sky-600 text-white"
                    : "bg-slate-100 dark:bg-slate-800/90 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700"
                }`}
              >
                <div className="whitespace-pre-wrap break-words">{msg.text}</div>

                {msg.svgDiagram && (
                  <div
                    className="mt-3 p-2 rounded-lg bg-white border border-slate-200 overflow-x-auto"
                    // Sanitized via sanitizeSvg() stripping scripts, foreignObject, and inline handlers
                    dangerouslySetInnerHTML={{ __html: msg.svgDiagram }}
                  />
                )}

                {msg.role === "model" && (
                  <div className="mt-2 flex items-center gap-3 pt-2 border-t border-slate-200/70 dark:border-slate-700/70">
                    <button
                      type="button"
                      onClick={() => playTTS(msg.id, msg.text)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400 hover:text-sky-600 dark:hover:text-sky-400"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      {speakingId === msg.id ? "Stop Audio" : "Listen"}
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 px-2">
              <Loader2 className="w-4 h-4 animate-spin text-sky-600" />
              Thinking through UCAT logic...
            </div>
          )}

          {errorMsg && (
            <div className="px-3 py-2 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300">
              {errorMsg}
            </div>
          )}

          <div ref={scrollEndRef} />
        </div>

        {/* Quick Actions + Input Bar */}
        <div className="p-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900 space-y-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {activeQuestion && (
              <button
                type="button"
                disabled={loading}
                onClick={() =>
                  sendMessage(false, "Give me a 15-second shortcut and explain why the traps are wrong.")
                }
                className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-sky-500 transition-colors"
              >
                Explain This Question
              </button>
            )}
            <button
              type="button"
              disabled={loading}
              onClick={() => sendMessage(true)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/60 text-xs font-medium text-sky-700 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-900/60 transition-colors"
            >
              <Shapes className="w-3.5 h-3.5" />
              Explain with Visual Diagram
            </button>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(false);
            }}
            className="flex items-center gap-2"
          >
            <button
              type="button"
              onClick={toggleRecording}
              title={recording ? "Stop recording" : "Voice question"}
              className={`p-2.5 rounded-lg border transition-colors shrink-0 ${
                recording
                  ? "bg-rose-600 border-rose-600 text-white"
                  : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-sky-600"
              }`}
            >
              {recording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>

            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about VR traps, DM syllogisms, QR calculator shortcuts, or SJT ethics..."
              className="flex-1 min-w-0 px-3.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />

            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white text-sm font-medium transition-colors shrink-0"
            >
              <Send className="w-4 h-4" />
              Send
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
