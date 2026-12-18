"use client";

import React, { useCallback, useEffect, useState } from "react";
import { io, Socket } from "socket.io-client";
import { MessageSquare, RefreshCw, Send } from "lucide-react";
import { toast } from "sonner";
import { client } from "../../lib/axios";
import { useAuthStore } from "../../stores/auth-store";
import { Button } from "../ui/button";

export interface ChatMessageRecord {
  id: string;
  bookingId?: string;
  senderId: string;
  recipientId?: string;
  content: string;
  createdAt: string;
}

interface BookingChatPanelProps {
  bookingId: string;
  recipientId?: string;
  recipientLabel?: string;
}

export const BookingChatPanel: React.FC<BookingChatPanelProps> = ({
  bookingId,
  recipientId,
  recipientLabel = "Booking Partner",
}) => {
  const currentUserId = useAuthStore((s: any) => s.user?.id);
  const accessToken = useAuthStore((s: any) => s.token || s.accessToken);
  const [messages, setMessages] = useState<ChatMessageRecord[]>([]);
  const [draft, setDraft] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [socketLive, setSocketLive] = useState(false);

  const loadMessages = useCallback(async () => {
    try {
      const params: Record<string, string | number> = { bookingId, limit: 50 };
      if (recipientId) params.otherUserId = recipientId;
      const res = await client.get("/chat/messages", { params });
      setMessages(Array.isArray(res.data) ? res.data : []);
    } catch {
      // Keep UI responsive without intrusive toast spam on background refresh
    } finally {
      setIsLoading(false);
    }
  }, [bookingId, recipientId]);

  useEffect(() => {
    loadMessages();

    const apiOrigin = String(
      client.defaults.baseURL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000",
    ).replace(/\/api\/v\d+\/?$/, "");

    let socket: Socket | null = null;
    try {
      socket = io(`${apiOrigin}/realtime`, {
        transports: ["websocket", "polling"],
        auth: accessToken ? { token: accessToken } : undefined,
      });

      socket.on("connect", () => {
        setSocketLive(true);
        socket?.emit("joinBookingRoom", { bookingId });
        if (currentUserId) {
          socket?.emit("joinUserRoom", { userId: currentUserId });
        }
      });

      socket.on("disconnect", () => setSocketLive(false));

      socket.on("chat.message", (incoming: ChatMessageRecord) => {
        if (!incoming) return;
        if (incoming.bookingId && incoming.bookingId !== bookingId) return;
        setMessages((prev) =>
          prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming],
        );
      });
    } catch {
      setSocketLive(false);
    }

    const fallbackInterval = setInterval(loadMessages, 20000);
    return () => {
      clearInterval(fallbackInterval);
      socket?.disconnect();
    };
  }, [loadMessages, bookingId, currentUserId, accessToken]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    setIsSending(true);
    try {
      const res = await client.post("/chat/messages", {
        bookingId,
        ...(recipientId ? { recipientId } : {}),
        content: trimmed,
      });
      setMessages((prev) =>
        prev.some((m) => m.id === res.data?.id) ? prev : [...prev, res.data],
      );
      setDraft("");
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to send message");
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="bg-card border border-border rounded-3xl p-5 shadow-xs space-y-4">
      <div className="flex items-center justify-between border-b border-divider pb-3">
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-xl bg-role-surface border border-role-accent/25 text-role-accent flex items-center justify-center">
            <MessageSquare className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-extrabold text-foreground">
                Booking Messages · {recipientLabel}
              </h3>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  socketLive
                    ? "bg-[var(--status-success-soft)] text-[var(--status-success)]"
                    : "bg-secondary text-muted-foreground"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    socketLive ? "bg-[var(--status-success)]" : "bg-muted-foreground"
                  }`}
                />
                {socketLive ? "Live" : "Sync"}
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Direct coordinator thread persisted for this reservation
            </p>
          </div>
        </div>
        <Button type="button" variant="ghost" size="xs" onClick={loadMessages}>
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </Button>
      </div>

      <div className="max-h-64 overflow-y-auto space-y-2.5 pr-1">
        {isLoading ? (
          <p className="text-xs text-muted-foreground py-6 text-center">Loading conversation...</p>
        ) : messages.length === 0 ? (
          <p className="text-xs text-muted-foreground py-6 text-center">
            No messages yet. Send gate instructions, ETA updates, or questions below.
          </p>
        ) : (
          messages.map((m) => {
            const mine = Boolean(currentUserId && m.senderId === currentUserId);
            return (
              <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-xs space-y-1 ${
                    mine
                      ? "bg-role-accent text-role-on-accent rounded-br-sm"
                      : "bg-secondary text-foreground border border-border rounded-bl-sm"
                  }`}
                >
                  <p className="leading-relaxed whitespace-pre-wrap">{m.content}</p>
                  <span
                    className={`block text-[10px] ${
                      mine ? "text-white/75 text-right" : "text-muted-foreground"
                    }`}
                  >
                    {new Date(m.createdAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>

      <form onSubmit={handleSend} className="flex items-center gap-2 pt-1">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={`Message ${recipientLabel}...`}
          maxLength={1500}
          className="flex-1 h-10 px-3.5 text-xs sm:text-sm text-foreground bg-secondary border border-border-strong rounded-full focus:bg-card focus:outline-none focus:border-role-accent"
        />
        <Button type="submit" size="sm" disabled={isSending || !draft.trim()} className="rounded-full px-4">
          <Send className="h-3.5 w-3.5" />
          Send
        </Button>
      </form>
    </div>
  );
};
