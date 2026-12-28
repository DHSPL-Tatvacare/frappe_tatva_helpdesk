<!-- Every ticket task the agent may see, on Helpdesk's own list page as Call Logs is; a click opens the task here, as a call log's does. -->
<template>
  <div class="flex flex-col">
    <LayoutHeader>
      <template #left-header>
        <div class="text-lg-medium text-ink-gray-9">{{ __("Tasks") }}</div>
      </template>
      <template #right-header>
        <Button
          :label="__('Create')"
          theme="gray"
          variant="solid"
          icon-left="lucide-plus"
          @click="newTask"
        />
      </template>
    </LayoutHeader>
    <ListViewBuilder
      ref="listViewRef"
      :options="options"
      @row-click="openTask"
    />
    <TaskDialog
      v-model:open="dialogOpen"
      v-model:ticket-id="ticketId"
      :pick-ticket="!editing"
      :ticket-title="editing?.ticket_title"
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
import { Avatar, Badge, Button, call, toast, usePageMeta } from "frappe-ui";
import { computed, h, ref, watch } from "vue";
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
    description: __("Create one here, or from a ticket's Tasks tab."),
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
const ticketId = ref("");
const typeFilters = ref<unknown>();
let asked = "";

function newTask() {
  asked = "";
  editing.value = null;
  ticketId.value = "";
  dialogOpen.value = true;
}

// The types the dialog's ticket offers, asked each time it opens or its ticket is picked. Only its pickers: `useTicket` would load the whole ticket.
const PICKERS = "tatva_connect.helpdesk.pickers.ticket_pickers";
watch([dialogOpen, ticketId], async ([isOpen, name]) => {
  if (!isOpen) return;
  typeFilters.value = undefined;
  if (!name) return;
  try {
    const pickers = await call(PICKERS, { name });
    if (ticketId.value === name) typeFilters.value = pickers.task_type;
  } catch (e) {
    toast.error(errorOf(e, __("Could not load task types")));
  }
});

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
  editing.value = task;
  ticketId.value = String(task.ticket);
  dialogOpen.value = true;
}

usePageMeta(() => ({ title: __("Tasks") }));
</script>
