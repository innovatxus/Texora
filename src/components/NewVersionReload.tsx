"use client";

import { useEffect } from "react";

/** The error a page from an older deploy gets when it calls a Server Action. */
const STALE_ACTION = /Server Action .* was not found|Failed to find Server Action/i;
const KEY = "texora:new-version-reload";
/** One reload per minute at most, so a real fault can't loop. */
const GUARD_MS = 60_000;

function reloadOnce() {
  try {
    const last = Number(sessionStorage.getItem(KEY) ?? 0);
    if (Date.now() - last < GUARD_MS) return;
    sessionStorage.setItem(KEY, String(Date.now()));
  } catch {
    // Storage blocked: still reload; the browser shows the new version.
  }
  window.location.reload();
}

/**
 * After a new deploy, a tab opened earlier still calls the previous build's
 * Server Actions, which no longer exist. Instead of a dead button, the page
 * reloads once onto the new version and the visitor tries again.
 */
export function NewVersionReload() {
  useEffect(() => {
    const check = (reason: unknown) => {
      const message = reason instanceof Error ? reason.message : String(reason ?? "");
      if (STALE_ACTION.test(message)) reloadOnce();
    };
    const onRejection = (event: PromiseRejectionEvent) => check(event.reason);
    const onError = (event: ErrorEvent) => check(event.error ?? event.message);
    window.addEventListener("unhandledrejection", onRejection);
    window.addEventListener("error", onError);
    return () => {
      window.removeEventListener("unhandledrejection", onRejection);
      window.removeEventListener("error", onError);
    };
  }, []);
  return null;
}
