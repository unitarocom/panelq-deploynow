"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import {
  createInitialRoom,
  DEMO_ROOM_CHANNEL,
  DEMO_ROOM_STORAGE_KEY,
  reduceRoom,
  upgradeRoomState,
} from "@/lib/quiz/demo-room";
import { safeGetItem, safeSetItem } from "@/lib/quiz/safe-storage";
import type { DemoRoomState, RoomAction } from "@/lib/quiz/types";

const SAME_TAB_EVENT = "panel-q-demo-room-updated";
const subscribeToHydration = () => () => undefined;

export type DemoSyncMode = "connecting" | "server" | "local";

function readRoom(): DemoRoomState {
  if (typeof window === "undefined") return createInitialRoom();
  const saved = safeGetItem(DEMO_ROOM_STORAGE_KEY);
  if (!saved) {
    const initial = createInitialRoom();
    safeSetItem(DEMO_ROOM_STORAGE_KEY, JSON.stringify(initial));
    return initial;
  }

  try {
    return upgradeRoomState(JSON.parse(saved) as DemoRoomState);
  } catch {
    const initial = createInitialRoom();
    safeSetItem(DEMO_ROOM_STORAGE_KEY, JSON.stringify(initial));
    return initial;
  }
}

function writeRoom(room: DemoRoomState) {
  safeSetItem(DEMO_ROOM_STORAGE_KEY, JSON.stringify(room));
  window.dispatchEvent(new CustomEvent(SAME_TAB_EVENT, { detail: room }));
  if (typeof BroadcastChannel === "undefined") return;
  try {
    const channel = new BroadcastChannel(DEMO_ROOM_CHANNEL);
    channel.postMessage(room);
    channel.close();
  } catch {
    // The shared server and storage event remain available as fallbacks.
  }
}

function acceptServerRoom(nextRoom: DemoRoomState) {
  const currentRoom = readRoom();
  if (
    currentRoom.stateVersion === nextRoom.stateVersion
    && currentRoom.updatedAt === nextRoom.updatedAt
  ) return;
  writeRoom(nextRoom);
}

export function useDemoRoom() {
  const [room, setRoom] = useState<DemoRoomState>(readRoom);
  const [syncMode, setSyncMode] = useState<DemoSyncMode>("connecting");
  const hydrated = useSyncExternalStore(
    subscribeToHydration,
    () => true,
    () => false,
  );

  useEffect(() => {
    const eventSource = typeof EventSource === "undefined"
      ? null
      : new EventSource("/api/demo-room/stream");
    eventSource?.addEventListener("message", (event) => {
      try {
        const serverRoom = JSON.parse(event.data) as DemoRoomState;
        acceptServerRoom(serverRoom);
        setSyncMode("server");
      } catch {
        setSyncMode("local");
      }
    });
    eventSource?.addEventListener("open", () => setSyncMode("server"));
    eventSource?.addEventListener("error", () => setSyncMode("local"));
    if (!eventSource) queueMicrotask(() => setSyncMode("local"));
    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== "undefined") {
      try {
        channel = new BroadcastChannel(DEMO_ROOM_CHANNEL);
      } catch {
        channel = null;
      }
    }
    const handleChannel = (event: MessageEvent<DemoRoomState>) => {
      setRoom(event.data);
    };
    const handleStorage = (event: StorageEvent) => {
      if (event.key === DEMO_ROOM_STORAGE_KEY) setRoom(readRoom());
    };
    const handleSameTab = (event: Event) => {
      const customEvent = event as CustomEvent<DemoRoomState>;
      setRoom(customEvent.detail);
    };

    channel?.addEventListener("message", handleChannel);
    window.addEventListener("storage", handleStorage);
    window.addEventListener(SAME_TAB_EVENT, handleSameTab);

    return () => {
      eventSource?.close();
      channel?.removeEventListener("message", handleChannel);
      channel?.close();
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener(SAME_TAB_EVENT, handleSameTab);
    };
  }, []);

  const dispatch = useCallback((action: RoomAction) => {
    const nextRoom = reduceRoom(readRoom(), action);
    writeRoom(nextRoom);
    void fetch("/api/demo-room", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action }),
    })
      .then(async (response) => {
        if (!response.ok) throw new Error(`Shared demo unavailable: ${response.status}`);
        const serverRoom = await response.json() as DemoRoomState;
        acceptServerRoom(serverRoom);
        setSyncMode("server");
      })
      .catch(() => setSyncMode("local"));
    return nextRoom;
  }, []);

  return { room, hydrated, dispatch, syncMode };
}
