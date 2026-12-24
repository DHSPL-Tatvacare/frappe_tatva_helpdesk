// What the Tasks tab, its dialog and the Tasks page share: the doctype, a task as listed, and a due time between the site's zone and the agent's.
import { __ } from "@/translation";
import type { TabObject } from "@/types";
import { dateFormat, getDateFormat } from "@/utils";
import { dayjsLocal } from "frappe-ui";
import TaskIcon from "~icons/lucide/list-checks";

// The tab both ticket pages show; a notice's #tasks opens it.
export const ticketTasksTab = (): TabObject => ({
  value: "tasks",
  label: __("Tasks"),
  iconLeft: TaskIcon,
});

export const TASK = "HD Ticket Task";
export const TASK_TYPE = "HD Ticket Task Type";
export const [OPEN, DONE, CANCELED] = ["Todo", "Done", "Canceled"];

export interface TicketTask {
  name: string;
  task_type: string;
  type_label: string | null;
  due_date: string;
  notes: string | null;
  assigned_to: string;
  status: string;
  completed_on: string | null;
}

const STORED = "YYYY-MM-DD HH:mm:ss";

export const at = (stored: string) =>
  dateFormat(stored, `${getDateFormat()} HH:mm`);
// `now` is the caller's ticking clock, so a task turns overdue while the page stays open.
export const isOverdue = (
  task: Pick<TicketTask, "status" | "due_date">,
  now: Date
) => task.status === OPEN && dayjsLocal(task.due_date).isBefore(now);

// DateTimePicker shows the text it is given and emits the site's time, so only what it shows is converted.
export const toPicker = (stored: string) =>
  stored ? dayjsLocal(stored).format(STORED) : "";
// A first pick of today carries no time yet, which reads as last midnight; it becomes the next full hour.
export function firstPick(stored: string) {
  const picked = dayjsLocal(stored);
  const now = dayjsLocal();
  const bare = picked.format("HH:mm:ss") === "00:00:00";
  if (!bare || !picked.isSame(now, "day")) return stored;
  const next = now.add(1, "hour").startOf("hour");
  return next.tz((window as any).timezone?.system).format(STORED);
}

export const errorOf = (e: any, fallback: string): string =>
  e?.messages?.[0] || e?.message || fallback;
