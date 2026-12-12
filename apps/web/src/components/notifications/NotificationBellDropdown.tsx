"use client";

import React, { useState, useEffect, useRef } from "react";
import { Bell, CheckCheck } from "lucide-react";
import { client } from "../../lib/axios";

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  isRead: boolean;
  createdAt: string;
}

export const NotificationBellDropdown = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  const fetchUnreadCount = async () => {
    try {
      const res = await client.get("/notifications/unread-count");
      setUnreadCount(res.data.unreadCount || 0);
    } catch (err) {
      console.error("Failed to load unread count", err);
    }
  };

  const fetchNotifications = async () => {
    try {
      const res = await client.get("/notifications");
      setNotifications(res.data || []);
    } catch (err) {
      console.error("Failed to load notifications", err);
    }
  };

  useEffect(() => {
    fetchUnreadCount();
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const handleToggle = () => {
    if (!isOpen) {
      fetchNotifications();
    }
    setIsOpen(!isOpen);
  };

  const handleMarkAllRead = async () => {
    try {
      await client.patch("/notifications/read-all");
      setUnreadCount(0);
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch (err) {
      console.error("Failed to mark all as read", err);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        onClick={handleToggle}
        aria-label="Toggle notifications"
        className="relative h-9 w-9 inline-flex items-center justify-center text-[#57534E] hover:text-[#141416] rounded-full border border-[#E5DFD3] bg-white hover:bg-[#FAF8F4] transition-colors cursor-pointer"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 bg-[#E14D2A] text-white text-[10px] font-extrabold h-4.5 min-w-4.5 px-1 rounded-full flex items-center justify-center ring-2 ring-[#FAF8F4] animate-pulse tabular-nums">
            {unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl border border-[#E5DFD3] shadow-2xl z-50 overflow-hidden">
          <div className="px-4 py-3 border-b border-[#EFECE4] flex items-center justify-between bg-[#FAF8F4]">
            <span className="text-xs font-extrabold uppercase tracking-[0.06em] text-[#141416]">
              Notifications
            </span>
            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllRead}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-[#E14D2A] hover:underline cursor-pointer"
              >
                <CheckCheck className="h-3 w-3" />
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-72 overflow-y-auto divide-y divide-[#EFECE4]">
            {notifications.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#8A857B]">
                No notifications right now.
              </div>
            ) : (
              notifications.map((item) => (
                <div
                  key={item.id}
                  className={`p-3.5 transition-colors ${
                    item.isRead ? "bg-white" : "bg-[#FFF1ED]/60"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-bold text-[#141416]">{item.title}</p>
                    {!item.isRead && (
                      <span className="h-2 w-2 rounded-full bg-[#E14D2A] shrink-0 mt-1" />
                    )}
                  </div>
                  <p className="text-[11px] text-[#66635B] mt-0.5 line-clamp-2 leading-relaxed">
                    {item.body}
                  </p>
                  <span className="text-[10px] text-[#8A857B] mt-1.5 block font-mono">
                    {new Date(item.createdAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
