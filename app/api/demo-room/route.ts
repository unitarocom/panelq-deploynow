import {
  applyServerDemoAction,
  getServerDemoRoom,
  isRoomAction,
  sharedDemoEnabled,
} from "@/lib/quiz/demo-room-server";

const MAX_REQUEST_CHARACTERS = 500_000;

function json(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: {
      "cache-control": "no-store, max-age=0",
      "x-panel-q-sync": "shared-development-server",
    },
  });
}

export async function GET() {
  if (!sharedDemoEnabled()) return json({ error: "Not found" }, 404);
  return json(getServerDemoRoom());
}

export async function POST(request: Request) {
  if (!sharedDemoEnabled()) return json({ error: "Not found" }, 404);

  const origin = request.headers.get("origin");
  const forwardedHost = request.headers.get("x-forwarded-host")
    ?.split(",")[0]
    .trim();
  const requestHost = forwardedHost || request.headers.get("host");
  if (origin && (!requestHost || new URL(origin).host !== requestHost)) {
    return json({ error: "Cross-origin request rejected" }, 403);
  }
  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    return json({ error: "JSON required" }, 415);
  }

  const rawBody = await request.text();
  if (rawBody.length > MAX_REQUEST_CHARACTERS) {
    return json({ error: "Request is too large" }, 413);
  }

  let body: unknown;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }

  const action = typeof body === "object" && body !== null && "action" in body
    ? body.action
    : null;
  if (!isRoomAction(action)) return json({ error: "Invalid room action" }, 400);

  return json(applyServerDemoAction(action));
}
