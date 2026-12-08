import {
  getServerDemoRoom,
  sharedDemoEnabled,
  subscribeToServerDemoRoom,
} from "@/lib/quiz/demo-room-server";
import type { DemoRoomState } from "@/lib/quiz/types";

const HEARTBEAT_INTERVAL_MS = 20_000;

export async function GET(request: Request) {
  if (!sharedDemoEnabled()) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }

  const encoder = new TextEncoder();
  let unsubscribe: (() => void) | undefined;
  let heartbeat: ReturnType<typeof setInterval> | undefined;
  let closed = false;

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const cleanup = () => {
        if (closed) return;
        closed = true;
        unsubscribe?.();
        if (heartbeat) clearInterval(heartbeat);
      };
      const enqueue = (chunk: string) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(chunk));
        } catch {
          cleanup();
        }
      };
      const send = (room: DemoRoomState) => {
        enqueue(`data: ${JSON.stringify(room)}\n\n`);
      };

      unsubscribe = subscribeToServerDemoRoom(send);
      send(getServerDemoRoom());
      heartbeat = setInterval(() => {
        enqueue(": keepalive\n\n");
      }, HEARTBEAT_INTERVAL_MS);
      request.signal.addEventListener("abort", cleanup, { once: true });
    },
    cancel() {
      closed = true;
      unsubscribe?.();
      if (heartbeat) clearInterval(heartbeat);
    },
  });

  return new Response(stream, {
    headers: {
      "cache-control": "no-cache, no-transform",
      connection: "keep-alive",
      "content-type": "text/event-stream; charset=utf-8",
      "x-accel-buffering": "no",
      "x-panel-q-sync": "shared-development-server",
    },
  });
}
