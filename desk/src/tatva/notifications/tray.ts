// The bell's rows as the CRM's bell shows them: Unread or All, one type or every type, and day groups, all read over the rows Helpdesk's own store fetched.
import { useAuthStore } from "@/stores/auth";
import { useNotificationStore } from "@/stores/notification";
import { __ } from "@/translation";
import { dateFormat, htmlToText } from "@/utils";
import type { NotificationLog } from "@framework/ui";
import { dayjsLocal, getCachedListResource } from "frappe-ui";
import { computed, ref, watch } from "vue";
import type { RouteLocationRaw } from "vue-router";

const SPA = "/helpdesk/";
const PAGE = 50; // the CRM bell's page

export interface TrayRow {
  name: string;
  creation: string;
  type: string;
  read: boolean;
  from: string;
  text: string;
  route: RouteLocationRaw | null;
  link?: string;
}
export interface DayGroup {
  key: string;
  label: string;
  items: TrayRow[];
}

// Shared by the panel and the phone's page, so a choice holds while the app is open.
const typeFilter = ref<string | null>(null);

function dayLabel(value: string) {
  const day = value.slice(0, 10);
  const today = dayjsLocal();
  if (day === today.format("YYYY-MM-DD")) return __("Today");
  if (day === today.subtract(1, "day").format("YYYY-MM-DD"))
    return __("Yesterday");
  return dateFormat(value, "D MMM YYYY");
}

// A link into Helpdesk opens in place; any other opens as a page.
function appRoute(link?: string) {
  if (!link) return null;
  const url = new URL(link, window.location.origin);
  if (url.origin !== window.location.origin || !url.pathname.startsWith(SPA))
    return null;
  return url.pathname.slice(SPA.length - 1) + url.search + url.hash;
}

export function useTray() {
  const store = useNotificationStore();
  const { controller } = store;
  const { userId } = useAuthStore();

  const rows = computed<TrayRow[]>(() =>
    controller.notifications.map((n: NotificationLog) => ({
      name: n.name,
      creation: String(n.creation),
      type: n.type || "Other",
      read: !!n.read,
      from: n.from_user || "",
      text: htmlToText(n.title || n.subject || "").trim(),
      route: store.routeFor(n) ?? appRoute(n.link),
      link: n.link,
    }))
  );
  // The store asks the server for unread rows; this drops each one as it is read.
  const scoped = computed(() =>
    store.readFilter === "unread"
      ? rows.value.filter((n) => !n.read)
      : rows.value
  );
  // Read off the rows, so a new type needs no list here.
  const typeCounts = computed(() => {
    const counts = new Map<string, number>();
    for (const n of scoped.value)
      counts.set(n.type, (counts.get(n.type) || 0) + 1);
    return [...counts].map(([type, count]) => ({ type, count }));
  });
  // Load more grows the page and reads it again from the top, as the CRM's bell does, so rows read meanwhile never shift the next ones.
  const feed = getCachedListResource([
    "notification_log_feed",
    "helpdesk",
    userId,
  ]);
  const loadingMore = computed(() => !!feed?.list.loading);
  function loadMore() {
    if (!feed || feed.list.loading) return;
    feed.update({ pageLength: feed.pageLength + PAGE });
    controller.reload();
  }

  // A chosen type whose last row was read gives way to every type.
  watch(typeCounts, (counts) => {
    if (typeFilter.value && !counts.some((c) => c.type === typeFilter.value))
      typeFilter.value = null;
  });

  const groups = computed(() => {
    const out: DayGroup[] = [];
    for (const n of scoped.value) {
      if (typeFilter.value && n.type !== typeFilter.value) continue;
      const key = n.creation.slice(0, 10);
      if (out[out.length - 1]?.key !== key)
        out.push({ key, label: dayLabel(n.creation), items: [] });
      out[out.length - 1].items.push(n);
    }
    return out;
  });

  return {
    controller,
    groups,
    loadingMore,
    loadMore,
    typeCounts,
    typeFilter,
  };
}
