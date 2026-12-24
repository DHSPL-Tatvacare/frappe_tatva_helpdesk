<!-- Every ticket task the agent may see, on Helpdesk's own list page as Call Logs is; a click opens the task here, as a call log's does. -->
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
    <TaskDialog
      v-if="editing"
      :key="editing.name"
      v-model:open="dialogOpen"
      :ticket-id="editing.ticket"
      :ticket-title="editing.ticket_title"
      :task="editing"
      :type-filters="typeFilters"
      @saved="listViewRef?.reload()"
    />
  </div>
</template>

<script setup lang="ts">
import { LayoutHeader, ListViewBuilder } from "@/components";
import { useUserStore } from "@/stores/user";
import { cellText } from "@/tatva/listTitles";
import { __ } from "@/translation";
import { Avatar, Badge, call, toast, usePageMeta } from "frappe-ui";
import { computed, h, nextTick, ref } from "vue";
import TaskIcon from "~icons/lucide/list-checks";
import TaskDialog from "./TaskDialog.vue";
import { at, errorOf, TASK, TASK_TYPE, type TicketTask } from "./ticketTasks";

const { getUser } = useUserStore();
const listViewRef = ref<any>(null);

const titleOf = (doctype: string, value: string) =>
  cellText(
    listViewRef.value?.list?.data,
    { type: "Link", options: doctype },
    value
  );
const text = (value: unknown) =>
  h("span", { class: "truncate flex-1 text-base" }, String(value ?? ""));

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
    due_date: { custom: ({ item }: any) => text(item && at(item)) },
    // The server's derived Task Status, in the colour it declares.
    due_state: {
      custom: ({ column, item }: any) =>
        item
          ? h(Badge, { label: __(item), theme: column.themes?.[item] })
          : null,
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

type OpenTask = TicketTask & { ticket: string; ticket_title: string };
const editing = ref<OpenTask | null>(null);
const dialogOpen = ref(false);
const typeFilters = ref<unknown>();
let asked = "";
async function openTask(name: string) {
  asked = name;
  let task: OpenTask;
  try {
    // The saved task, never the row: a row holds only the columns on show, and a save would blank the rest.
    [task] = await call("frappe.client.get_list", {
      doctype: TASK,
      filters: { name },
      fields: [
        "name",
        "ticket",
        "ticket.subject as ticket_title",
        "task_type",
        "task_type.label as type_label",
        "due_date",
        "notes",
        "assigned_to",
        "status",
      ],
    });
    if (!task) throw new Error(__("This task is no longer here"));
  } catch (e) {
    toast.error(errorOf(e, __("Could not open the task")));
    return;
  }
  if (asked !== name) return;
  typeFilters.value = undefined;
  editing.value = task;
  await nextTick();
  dialogOpen.value = true;
  // Only this ticket's pickers: `useTicket` would load the whole ticket.
  call("tatva_connect.helpdesk.pickers.ticket_pickers", { name: task.ticket })
    .then((pickers: { task_type: unknown }) => {
      if (editing.value?.name === name) typeFilters.value = pickers.task_type;
    })
    .catch((e: unknown) =>
      toast.error(errorOf(e, __("Could not load task types")))
    );
}

usePageMeta(() => ({ title: __("Tasks") }));
</script>
