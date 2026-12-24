// Helpdesk's hold on the ONE push layer tatva_connect serves (public/js/push.js), as the CRM's tatva/push.js is: it gives the layer Helpdesk's request, user and state, and names no Firebase.
import { useAuthStore } from "@/stores/auth";
import { call } from "frappe-ui";
import { reactive, watch } from "vue";
import {
  notificationSettings,
  type NotificationSettingsData,
} from "./notificationSettings";

type PushState =
  | "off"
  | "unsupported"
  | "ask"
  | "declined"
  | "blocked"
  | "working"
  | "on"
  | "failed";
interface PushLayer {
  forget: () => Promise<void>;
  follow: (settings: NotificationSettingsData) => unknown;
  enable: () => Promise<void>;
  disable: () => Promise<void>;
}

// This browser's push state, and the error when failed.
export const pushDevice = reactive({ state: "off" as PushState, error: "" });
// The longest a logout waits for this browser to be forgotten, so a slow answer never holds it.
const FORGET_MS = 2000;

let layer: PushLayer | null = null;
let loading: Promise<PushLayer | null> | null = null;

function set(state: PushState, error = "") {
  pushDevice.state = state;
  pushDevice.error = error;
}

// Loaded once with the app, so a later tap reaches the browser's prompt with nothing to wait for; null for a portal customer.
function load() {
  loading ??= call("tatva_connect.notifications.api.push_client")
    .then((c: { url: string } | null) =>
      c ? import(/* @vite-ignore */ c.url) : null
    )
    .then((m: any) => {
      layer =
        m &&
        m.createPush({
          call,
          user: () => useAuthStore().userId,
          onState: set,
        });
      return layer;
    })
    .catch((e: unknown) => {
      loading = null; // the next tap tries again
      throw e;
    });
  return loading!;
}

function failed(e: any) {
  console.error("[tatva push]", e);
  set("failed", e?.messages?.[0] || e?.message || String(e));
}

// Logout: this browser stops getting the agent's pushes, waiting at most FORGET_MS while the session still stands.
export const forgetThisDevice = () =>
  Promise.race([
    load().then((push) => push?.forget()),
    new Promise<void>((resolve) => setTimeout(resolve, FORGET_MS)),
  ]);

export const enableThisDevice = () =>
  layer
    ? layer.enable()
    : load()
        .then((push) => push?.enable())
        .catch(failed);

export const disableThisDevice = () =>
  load()
    .then((push) => push?.disable())
    .catch(failed);

// Once per app load: follow whether the agent wants push, with no prompt; a portal customer has no layer, so nothing is read for them.
export function startPush() {
  load()
    .then((push) => {
      if (!push) return;
      const settings = notificationSettings();
      watch(
        // Only the server's own answer: a copy this browser stored may be out of date, and would drop a working device.
        () =>
          settings.fetched &&
          (settings.data as NotificationSettingsData | undefined),
        (data) => data && push.follow(data),
        { immediate: true }
      );
      if (!settings.fetched && !settings.loading) settings.fetch();
    })
    .catch(failed);
}
