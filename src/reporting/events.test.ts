import { emitEvent } from "./events";

describe("Curious Reader events", () => {
  beforeEach(() => {
    window.history.replaceState({}, "", "/index.html?cr_user_id=opaque-user");
    delete window.ReactNativeWebView;
  });

  it("silently does nothing without the container bridge", () => {
    expect(() => emitEvent("user_sessions_data", { type: "session_started", lang: "english" })).not.toThrow();
  });

  it("posts one well-formed envelope", () => {
    const postMessage = vi.fn();
    window.ReactNativeWebView = { postMessage };
    emitEvent("user_sessions_data", { type: "session_started", lang: "english" });
    expect(postMessage).toHaveBeenCalledTimes(1);
    const message = JSON.parse(postMessage.mock.calls[0][0]);
    expect(message.type).toBe("cr_event");
    expect(message.payload).toMatchObject({
      cr_user_id: "opaque-user",
      sub_app_id: "pick-1-of-x-vocabulary",
      payload_version: 1,
      collection: "user_sessions_data",
      data: { type: "session_started", lang: "english" },
    });
    expect(message.payload.payload_id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });

  it("never lets a bridge exception affect gameplay", () => {
    window.ReactNativeWebView = { postMessage: () => { throw new Error("bridge failure"); } };
    expect(() => emitEvent("user_sessions_data", { type: "session_started", lang: "english" })).not.toThrow();
  });
});
