// The agent's own notification settings: one resource the settings page and push share, over the CRM's endpoints with Helpdesk's rows.
import { __ } from "@/translation";
import { createResource } from "frappe-ui";
import { ref } from "vue";

const API = "tatva_connect.notifications.api";
const APP = "helpdesk";

// Whether the phone's Notifications sheet is open.
export const notificationSheetOpen = ref(false);

export type Channel = "bell" | "email" | "push";
// What the settings show: the list, one channel, or quiet hours.
export type Screen = "list" | Channel | "quiet";
export const SCREEN_TITLES: Record<Screen, string> = {
  list: __("Notifications"),
  bell: __("Bell"),
  email: __("Email"),
  push: __("Push"),
  quiet: __("Quiet hours"),
};
export const NOT_ON = __("Not switched on for your team");
export const SYSTEM_OFF = __("Turn on System notifications to use this");
// The server's own day names, in its order.
export const QUIET_WEEK = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

export type SaveValues = (values: Record<string, unknown>) => void;
export type SaveSetting = (row: Cell, on: boolean) => void;

export interface Cell {
  fieldname: string;
  enabled: boolean;
}
export interface Toggle extends Cell {
  label: string;
  description: string;
  available?: boolean;
}
export interface Notice {
  type: string;
  label: string;
  description: string;
  available: boolean;
  bell: Cell | null;
  email: Cell | null;
  push: Cell | null;
}
export interface LeadTime {
  fieldname: string;
  value: string;
  options: { label: string; value: string }[];
}
export interface Quiet {
  on: boolean;
  from: string;
  to: string;
  days: string[];
  time_zone: string;
  available: boolean;
}
export interface NotificationSettingsData {
  bell: { label: string; description: string };
  master: Toggle;
  email: Toggle;
  push: Toggle & { wanted: boolean }; // wanted: across every app's notices, for the one registration this browser holds
  grid: Notice[];
  lead: LeadTime;
  moving_lead: LeadTime;
  waiting_lead: LeadTime | null;
  quiet: Quiet;
}

export const notificationSettings = () =>
  createResource({
    url: `${API}.get_my_notification_settings`,
    params: { app: APP },
    cache: ["tatvaNotifications", "settings", APP], // per app: the CRM shares this address and the browser's store
  });

export const saveRequest = () =>
  createResource({
    url: `${API}.save_my_notification_settings`,
    makeParams: (values: Record<string, unknown>) => ({ values, app: APP }),
  });
