"use client";

import { useEffect, useState } from "react";

type NetworkInfo = {
  preferredOrigin?: string;
};

export function useJoinUrl(path = "/join/demo") {
  const [joinUrl, setJoinUrl] = useState("");

  useEffect(() => {
    const currentOrigin = window.location.origin;
    const currentHost = window.location.hostname;
    const useDetectedLan = currentHost === "localhost" || currentHost === "127.0.0.1";

    queueMicrotask(() => setJoinUrl(`${currentOrigin}${path}`));
    if (!useDetectedLan) return;

    const controller = new AbortController();
    void fetch("/api/network-info", {
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) return;
        const info = await response.json() as NetworkInfo;
        if (info.preferredOrigin) setJoinUrl(`${info.preferredOrigin}${path}`);
      })
      .catch(() => undefined);

    return () => controller.abort();
  }, [path]);

  return joinUrl;
}
