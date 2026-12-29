<!-- A ticket's Tasks tab: open tasks by due date, then finished ones; one tap marks a task done, a tap on its row opens it. -->
<template>
  <div class="flex min-h-0 flex-1 flex-col">
    <!-- the CRM's Tasks tab row: its name, and its button at the right -->
    <div class="flex shrink-0 items-center gap-3 px-3 pt-4 sm:px-5">
      <h2 class="min-w-0 truncate text-xl font-semibold text-ink-gray-8">
        {{ __("Tasks") }}
      </h2>
      <Button
        class="max-sm:!h-11 ms-auto shrink-0"
        theme="gray"
        variant="solid"
        icon-left="lucide-plus"
        :label="__('New task')"
        @click="edit(null)"
      />
    </div>
    <div
      v-if="!tasks.data && !failed"
      class="flex flex-col gap-3 px-3 py-4 sm:px-5"
    >
      <Skeleton v-for="n in 3" :key="n" class="h-12 w-full rounded" />
    </div>
    <div
      v-else-if="failed || !tasks.data.length"
      class="relative min-h-60 flex-1"
    >
      <EmptyState v-bind="empty" :icon="TaskIcon" />
    </div>
    <template v-else>
      <div class="min-h-0 flex-1 overflow-y-auto px-3 pb-6 sm:px-5">
        <section v-for="group in groups" :key="group.label" class="pt-3">
          <h3 class="pb-1 text-sm text-ink-gray-5">{{ group.label }}</h3>
          <ul class="divide-y divide-outline-gray-1">
            <li
              v-for="task in group.tasks"
              :key="task.name"
              class="flex items-start gap-1 py-1.5"
            >
              <Button
                variant="ghost"
                class="max-sm:!size-11 shrink-0"
                :icon="
                  task.status === OPEN
                    ? 'lucide-circle'
                    : task.status === DONE
                    ? 'lucide-circle-check'
                    : 'lucide-circle-x'
                "
                :aria-label="
                  task.status === OPEN
                    ? __('Mark {0} as done', [nameOf(task)])
                    : __('Reopen {0}', [nameOf(task)])
                "
                :disabled="busy === task.name"
                @click="setStatus(task, task.status === OPEN ? DONE : OPEN)"
              />
              <button
                type="button"
                class="flex min-w-0 flex-1 flex-col gap-1 rounded px-1 py-1 text-start hover:bg-surface-gray-1 focus-visible:ring-2 focus-visible:ring-outline-gray-3"
                @click="edit(task)"
              >
                <span
                  class="w-full truncate text-p-base font-medium"
                  :class="
                    task.status === OPEN ? 'text-ink-gray-8' : 'text-ink-gray-5'
                  "
                >
                  {{ nameOf(task) }}
                </span>
                <span
                  v-if="task.notes"
                  class="line-clamp-2 w-full whitespace-pre-line text-p-sm text-ink-gray-6"
                >
                  {{ task.notes }}
                </span>
                <span
                  class="flex w-full flex-wrap items-center gap-x-2 gap-y-1 text-p-sm text-ink-gray-5"
                >
                  <span>{{ whenOf(task) }}</span>
                  <Badge
                    v-if="isOverdue(task, now)"
                    theme="red"
                    :label="__('Overdue')"
                  />
                  <Badge
                    v-else-if="task.status === CANCELED"
                    :label="__('Canceled')"
                  />
                </span>
              </button>
              <Tooltip :text="getUser(task.assigned_to).full_name">
                <span class="mt-1.5 shrink-0">
                  <UserAvatar :name="task.assigned_to" size="sm" />
                </span>
              </Tooltip>
              <Dropdown :options="actionsOf(task)" align="end">
                <Button
                  variant="ghost"
                  icon="lucide-ellipsis"
                  class="max-sm:!size-11 shrink-0"
                  :aria-label="__('More actions for {0}', [nameOf(task)])"
                />
              </Dropdown>
            </li>
          </ul>
        </section>
      </div>
    </template>
    <TaskDialog
      v-model:open="dialogOpen"
      :ticket-id="ticketId"
      :task="editing"
      :type-filters="pickers?.task_type"
      @saved="tasks.reload()"
    />
  </div>
</template>

<script setup lang="ts">
import EmptyState from "@/components/EmptyState.vue";
import UserAvatar from "@/components/UserAvatar.vue";
import { useTicket } from "@/composables/useTicket";
import { globalStore } from "@/stores/globalStore";
import { useUserStore } from "@/stores/user";
import { __ } from "@/translation";
import { useNow } from "@vueuse/core";
import {
  Badge,
  Button,
  createListResource,
  Dropdown,
  Skeleton,
  toast,
  Tooltip,
} from "frappe-ui";
import { computed, ref } from "vue";
import TaskIcon from "~icons/lucide/list-checks";
import TaskDialog from "./TaskDialog.vue";
import {
  at,
  CANCELED,
  DONE,
  errorOf,
  isOverdue,
  OPEN,
  TASK,
  type TicketTask,
} from "./ticketTasks";

const props = defineProps<{ ticketId: string }>();

const pickers = computed(() => useTicket(props.ticketId).pickers.data);
const { $dialog } = globalStore();
const { getUser } = useUserStore();

const failed = ref("");
const tasks = createListResource({
  doctype: TASK,
  fields: [
    "name",
    "task_type",
    "task_type.label as type_label",
    "due_date",
    "notes",
    "assigned_to",
    "status",
    "completed_on",
  ],
  filters: { ticket: props.ticketId },
  orderBy: "due_date asc",
  pageLength: 500,
  auto: true,
  onSuccess: () => (failed.value = ""),
  onError: (e: unknown) =>
    (failed.value = errorOf(e, __("Something went wrong"))),
});

const empty = computed(() =>
  failed.value
    ? {
        title: __("Could not load tasks"),
        description: failed.value,
        actions: [{ label: __("Try again"), onClick: () => tasks.reload() }],
      }
    : {
        title: __("No tasks yet"),
        description: __(
          "Add a task to plan the next step. Its assignee is reminded."
        ),
      }
);

const groups = computed(() => {
  const rows: TicketTask[] = tasks.data || [];
  const finished = rows
    .filter((t) => t.status !== OPEN)
    .sort((a, b) => b.due_date.localeCompare(a.due_date));
  return [
    { label: __("Open"), tasks: rows.filter((t) => t.status === OPEN) },
    { label: __("Finished"), tasks: finished },
  ].filter((group) => group.tasks.length);
});

const nameOf = (task: TicketTask) => task.type_label || task.task_type;
const whenOf = (task: TicketTask) =>
  task.status === DONE && task.completed_on
    ? __("Done {0}", [at(task.completed_on)])
    : __("Due {0}", [at(task.due_date)]);

const now = useNow({ interval: 60_000 });

const dialogOpen = ref(false);
const editing = ref<TicketTask | null>(null);
function edit(task: TicketTask | null) {
  editing.value = task;
  dialogOpen.value = true;
}

const busy = ref("");
function setStatus(task: TicketTask, status: string) {
  busy.value = task.name;
  tasks.setValue
    .submit({ name: task.name, status })
    .catch((e: unknown) =>
      toast.error(errorOf(e, __("Could not update the task")))
    )
    .finally(() => (busy.value = ""));
}

function actionsOf(task: TicketTask) {
  const move =
    task.status === OPEN
      ? {
          label: __("Cancel task"),
          icon: "lucide-circle-x",
          onClick: () => setStatus(task, CANCELED),
        }
      : {
          label: __("Reopen"),
          icon: "lucide-rotate-ccw",
          onClick: () => setStatus(task, OPEN),
        };
  return [
    { label: __("Edit"), icon: "lucide-pencil", onClick: () => edit(task) },
    move,
    {
      label: __("Delete"),
      icon: "lucide-trash-2",
      theme: "red",
      onClick: () => confirmDelete(task),
    },
  ];
}

function confirmDelete(task: TicketTask) {
  $dialog({
    title: __("Delete this task?"),
    message: __("{0} will be removed from this ticket.", [nameOf(task)]),
    actions: [
      {
        label: __("Delete"),
        variant: "solid",
        theme: "red",
        onClick({ close }: { close: () => void }) {
          close();
          tasks.delete
            .submit(task.name)
            .catch((e: unknown) =>
              toast.error(errorOf(e, __("Could not delete the task")))
            );
        },
      },
    ],
  });
}
</script>
