export type BridgeCollection = "user_sessions_data" | "summary_data";

declare global {
  interface Window {
    ReactNativeWebView?: {
      postMessage: (message: string) => void;
    };
  }
}

const SUB_APP_ID = "pick-1-of-x-vocabulary";

function uuidv4(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (value) => value.toString(16).padStart(2, "0"));
  return `${hex.slice(0, 4).join("")}-${hex[4]}${hex[5]}-${hex[6]}${hex[7]}-${hex[8]}${hex[9]}-${hex.slice(10).join("")}`;
}

export function emitEvent(
  collection: BridgeCollection,
  data: Record<string, unknown>,
  options?: Record<string, "add" | "replace">,
): void {
  try {
    const postMessage = window.ReactNativeWebView?.postMessage;
    if (typeof postMessage !== "function") return;
    const crUserId = new URLSearchParams(window.location.search).get("cr_user_id") ?? "";
    const message = JSON.stringify({
      type: "cr_event",
      payload: {
        payload_id: uuidv4(),
        cr_user_id: crUserId,
        sub_app_id: SUB_APP_ID,
        payload_version: 1,
        collection,
        timestamp: new Date().toISOString(),
        data,
        ...(options ? { options } : {}),
      },
    });
    if (new TextEncoder().encode(message).byteLength > 64 * 1024) return;
    postMessage(message);
  } catch {
    // Reporting must never change gameplay state.
  }
}
