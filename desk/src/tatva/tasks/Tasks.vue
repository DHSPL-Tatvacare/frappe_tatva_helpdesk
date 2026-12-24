<!-- Every ticket task the agent may see, on Helpdesk's own list page as Call Logs is; a click opens its ticket's Tasks tab. -->
<template>
  <div class="flex flex-col">
    <LayoutHeader>
      <template #left-header>
        <div class="text-lg-medium text-ink-gray-9">{{ __("Tasks") }}</div>
      </template>
    </LayoutHeader>
    <ListViewBuilder
      ref="listViewRef"
      :options="options"
      @row-click="openTask"
    />
  </div>
</template>

<script setup lang="ts">
import { LayoutHeader, ListViewBuilder } from "@/components";
import { useUserStore } from "@/stores/user";
import { cellText } from "@/tatva/listTitles";
import { __ } from "@/translation";
import { useNow } from "@vueuse/core";
import { Avatar, Badge, usePageMeta } from "frappe-ui";
import { computed, h, ref } from "vue";
import { useRouter } from "vue-router";
import TaskIcon from "~icons/lucide/list-checks";
import { at, DONE, isOverdue, TASK, TASK_TYPE } from "./ticketTasks";

const router = useRouter();
const { getUser } = useUserStore();
const now = useNow({ interval: 60_000 });
const listViewRef = ref<any>(null);

const titleOf = (doctype: string, value: string) =>
  cellText(
    listViewRef.value?.list?.data,
    { type: "Link", options: doctype },
    value
  );
const text = (value: unknown) =>
  h("span", { class: "truncate text-base" }, String(value ?? ""));

const options = computed(() => ({
  doctype: TASK,
  selectable: true,
  showSelectBanner: true,
  emptyState: {
    title: __("No tasks found"),
    icon: h(TaskIcon, { class: "h-10 w-10" }),
    description: __("Tasks are added from a ticket's Tasks tab."),
  },
  columnConfig: {
    task_type: { custom: ({ item }: any) => text(titleOf(TASK_TYPE, item)) },
    ticket: { custom: ({ item }: any) => text(titleOf("HD Ticket", item)) },
    due_date: {
      custom: ({ row, item }: any) =>
        h("div", { class: "flex min-w-0 items-center gap-2" }, [
          text(item && at(item)),
          isOverdue(row, now.value)
            ? h(Badge, { theme: "red", label: __("Overdue") })
            : null,
        ]),
    },
    status: {
      custom: ({ item }: any) =>
        h(Badge, { label: __(item), theme: item === DONE ? "green" : "gray" }),
    },
    assigned_to: {
      prefix: ({ row }: any) =>
        h(Avatar, {
          shape: "circle",
          size: "sm",
          image: getUser(row.assigned_to).user_image,
          label: getUser(row.assigned_to).full_name,
        }),
      custom: ({ item }: any) => text(getUser(item).full_name),
    },
  },
}));

function openTask(name: string) {
  const row = listViewRef.value?.list?.data?.data?.find(
    (task: { name: string }) => task.name === name
  );
  if (!row) return;
  router.push({
    name: "TicketAgent",
    params: { ticketId: row.ticket },
    hash: "#tasks",
  });
}

usePageMeta(() => ({ title: __("Tasks") }));
</script>
