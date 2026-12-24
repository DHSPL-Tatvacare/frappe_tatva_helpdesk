// The agent's own notification settings: one resource the settings page and push share, over the CRM's endpoints with Helpdesk's rows.
import { createResource } from "frappe-ui";
import { ref } from "vue";

const API = "tatva_connect.notifications.api";
const APP = "helpdesk";

// Whether the phone's Notifications sheet is open.
export const notificationSheetOpen = ref(false);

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
export interface NotificationSettingsData {
  master: Toggle;
  email: Toggle;
  push: Toggle & { wanted: boolean }; // wanted: across every app's notices, for the one registration this browser holds
  grid: Notice[];
  lead: LeadTime;
  moving_lead: LeadTime;
  waiting_lead: LeadTime | null;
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
