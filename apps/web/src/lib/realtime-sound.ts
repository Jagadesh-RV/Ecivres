import { io, Socket } from "socket.io-client";

const SOCKET_BASE_URL =
  (process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:5001/api/v1").replace(/\/api\/v1\/?$/, "");

export function createRealtimeSocket(): Socket {
  let token: string | undefined;
  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem("auth");
      if (raw) token = JSON.parse(raw)?.access_token;
    } catch {
      // ignore
    }
  }

  return io(`${SOCKET_BASE_URL}/realtime`, {
    transports: ["websocket", "polling"],
    auth: token ? { token } : undefined,
    autoConnect: true,
  });
}

let activeAudioCtx: AudioContext | null = null;
let ringInterval: ReturnType<typeof setInterval> | null = null;

export function playUrgentDispatchAlert() {
  if (typeof window === "undefined") return;

  try {
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      navigator.vibrate([400, 150, 400, 150, 400]);
    }
  } catch {
    // vibration not supported
  }

  stopUrgentDispatchAlert();

  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    activeAudioCtx = new AudioCtx();

    const triggerChime = () => {
      if (!activeAudioCtx) return;
      const now = activeAudioCtx.currentTime;
      const osc = activeAudioCtx.createOscillator();
      const gain = activeAudioCtx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.setValueAtTime(1174.66, now + 0.14);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
      osc.connect(gain);
      gain.connect(activeAudioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.45);
    };

    triggerChime();
    ringInterval = setInterval(triggerChime, 2200);
  } catch {
    // autoplay policy blocked until interaction
  }
}

export function stopUrgentDispatchAlert() {
  if (ringInterval) {
    clearInterval(ringInterval);
    ringInterval = null;
  }
  if (activeAudioCtx) {
    activeAudioCtx.close().catch(() => undefined);
    activeAudioCtx = null;
  }
}
