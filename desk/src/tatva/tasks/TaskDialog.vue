<!-- One ticket task, new or saved: its type, when it is due, notes and who does it; a dialog on desktop, a bottom sheet on a phone. -->
<template>
  <DefineBody>
    <div class="flex flex-col gap-4">
      <div
        v-if="ticketTitle"
        class="flex min-h-7 items-center justify-between gap-3 text-base max-sm:min-h-11"
      >
        <span class="min-w-0 truncate text-ink-gray-7">
          #{{ ticketId }} {{ ticketTitle }}
        </span>
        <RouterLink
          class="flex shrink-0 items-center gap-1 font-medium text-ink-gray-9 underline underline-offset-2 max-sm:min-h-11"
          :to="{
            name: 'TicketAgent',
            params: { ticketId },
            hash: `#${ticketTasksTab().value}`,
          }"
        >
          {{ __("Go to ticket") }}
          <ArrowUpRightIcon class="size-4" />
        </RouterLink>
      </div>
      <Link
        v-if="pickTicket"
        v-model="ticketId"
        doctype="HD Ticket"
        variant="outline"
        required
        show-description
        :label="__('Ticket')"
        :placeholder="__('Select a ticket')"
        :filters="LIVE_TICKETS"
      />
      <Combobox
        v-model="values.task_type"
        trigger="button"
        variant="outline"
        required
        :label="__('Type')"
        :placeholder="__('Select a type')"
        :options="typeOptions"
        :disabled="pickTicket && (!typeFilters || types.list.loading)"
        :loading="types.list.loading"
        :empty-text="
          types.list.error
            ? __('Could not load task types. Close this and try again.')
            : __('No task types are set up for this ticket')
        "
      />
      <DateTimePicker
        :model-value="toPicker(values.due_date)"
        variant="outline"
        required
        :label="__('Due date and time')"
        :placeholder="__('Select date and time')"
        :format="`${getDateFormat()} HH:mm`"
        @update:model-value="pickDue"
      />
      <Combobox
        v-model="values.assigned_to"
        trigger="button"
        variant="outline"
        required
        :label="__('Assigned to')"
        :placeholder="__('Select an agent')"
        :options="agentOptions"
        :loading="agentStore.agents.list.loading"
      />
      <Combobox
        v-if="task"
        v-model="values.status"
        trigger="button"
        variant="outline"
        required
        :label="__('Status')"
        :options="statusOptions"
      />
      <Textarea
        v-model="values.notes"
        variant="outline"
        :rows="4"
        :label="__('Notes')"
        :placeholder="__('What needs to happen')"
      />
      <ErrorMessage v-if="error" :message="error" />
    </div>
  </DefineBody>

  <DefineSubmit>
    <div class="flex justify-end">
      <Button
        variant="solid"
        class="max-sm:!h-11 w-full sm:w-auto"
        :label="task ? __('Save') : __('Add task')"
        :loading="saving"
        :disabled="!ready"
        @click="save"
      />
    </div>
  </DefineSubmit>

  <!-- The sheet scrolls its own body; the submit stays pinned inside that one scroll. -->
  <BottomSheet v-if="isMobileView" v-model:open="open" :title="title">
    <div class="px-4"><ReuseBody /></div>
    <div class="sticky bottom-0 z-10 bg-surface-base px-4 py-4">
      <ReuseSubmit />
    </div>
  </BottomSheet>
  <Dialog v-else v-model:open="open" :title="title">
    <template #default><ReuseBody /></template>
    <template #actions><ReuseSubmit /></template>
  </Dialog>
</template>

<script setup lang="ts">
import { Link } from "@/components";
import { useScreenSize } from "@/composables/screen";
import { useAgentStore } from "@/stores/agent";
import { useAuthStore } from "@/stores/auth";
import { __ } from "@/translation";
import { getDateFormat } from "@/utils";
import { createReusableTemplate } from "@vueuse/core";
import {
  BottomSheet,
  Button,
  call,
  Combobox,
  createListResource,
  DateTimePicker,
  Dialog,
  ErrorMessage,
  Textarea,
} from "frappe-ui";
import { computed, reactive, ref, watch } from "vue";
import ArrowUpRightIcon from "~icons/lucide/arrow-up-right";
import {
  CANCELED,
  DONE,
  errorOf,
  firstPick,
  OPEN,
  TASK,
  TASK_TYPE,
  ticketTasksTab,
  toPicker,
  type TicketTask,
} from "./ticketTasks";

// `typeFilters` is the server's own answer for the ticket's line (ticket_pickers); `ticketTitle` shows a link to the ticket, for a page outside it; `pickTicket` asks which ticket a new task is for.
const props = defineProps<{
  task: TicketTask | null;
  typeFilters?: unknown;
  ticketTitle?: string;
  pickTicket?: boolean;
}>();
const emit = defineEmits<{ saved: [] }>();
const open = defineModel<boolean>("open", { default: false });
const ticketId = defineModel<string>("ticketId", { required: true });

// A merged ticket is closed for good; its tasks live on the one it merged into.
const LIVE_TICKETS = { is_merged: 0 };

// The body and submit are written once and shown in a Dialog, or a BottomSheet on a phone.
const [DefineBody, ReuseBody] = createReusableTemplate();
const [DefineSubmit, ReuseSubmit] = createReusableTemplate();
const { isMobileView } = useScreenSize();

const agentStore = useAgentStore();
const authStore = useAuthStore();

const title = computed(() => (props.task ? __("Edit task") : __("New task")));
const values = reactive({
  task_type: null as string | null,
  due_date: "",
  assigned_to: null as string | null,
  notes: "",
  status: OPEN,
});
const statusOptions = [OPEN, DONE, CANCELED].map((value) => ({
  label: __(value),
  value,
}));
const saving = ref(false);
const error = ref("");

// The types this ticket's business line offers, by the server's own filters; read when the dialog opens.
const types = createListResource({
  doctype: TASK_TYPE,
  fields: ["name", "label"],
  orderBy: "label asc",
  pageLength: 500,
});

type Option = { label: string; value: string };
// A saved value stays shown even when it is no longer offered, such as a retired type.
const withSaved = (options: Option[], value?: string, label?: string | null) =>
  !value || options.some((o) => o.value === value)
    ? options
    : [{ label: label || value, value }, ...options];

const typeOptions = computed(() =>
  withSaved(
    (types.data || []).map((t: { name: string; label: string }) => ({
      label: t.label,
      value: t.name,
    })),
    props.task?.task_type,
    props.task?.type_label
  )
);
const agentOptions = computed(() =>
  withSaved(
    (agentStore.dropdown || []).map(({ label, value }: Option) => ({
      label,
      value,
    })),
    props.task?.assigned_to
  )
);

const ready = computed(
  () =>
    !!(
      ticketId.value &&
      values.task_type &&
      values.due_date &&
      values.assigned_to &&
      values.status
    )
);

function pickDue(stored: string) {
  values.due_date =
    stored && !values.due_date ? firstPick(stored) : stored || "";
}

// What the form opened with, so an edit sends only what the agent changed and a colleague's newer change stays.
let loaded = { ...values };
function fill() {
  const { task } = props;
  error.value = "";
  values.task_type = task?.task_type || null;
  values.due_date = task?.due_date || "";
  values.assigned_to = task?.assigned_to || null;
  values.notes = task?.notes || "";
  values.status = task?.status || OPEN;
  loaded = { ...values };
}

watch(
  open,
  (isOpen) => {
    if (!isOpen) return;
    fill();
    const { agents } = agentStore;
    if (!agents.data && !agents.list.loading) agents.reload();
  },
  { immediate: true }
);
// Another ticket may offer other types.
watch(ticketId, () => {
  if (props.pickTicket) values.task_type = null;
});
// A new task starts with the agent who adds it, once the agent list says they are one.
watch(
  [open, () => agentStore.dropdown],
  ([isOpen, agents]) => {
    const me = authStore.userId;
    if (isOpen && !props.task && !values.assigned_to)
      values.assigned_to = agents?.some((o: Option) => o.value === me)
        ? me
        : null;
  },
  { immediate: true }
);
// Keyed on content: the ticket's pickers reload on every save, mostly with the same filters.
watch(
  [open, () => JSON.stringify(props.typeFilters)],
  ([isOpen, filters]) => {
    if (!isOpen || !filters) return;
    types.update({ filters: JSON.parse(filters) });
    types.reload();
  },
  { immediate: true }
);

function save() {
  const changed = Object.fromEntries(
    Object.entries(values).filter(
      ([field, value]) => value !== loaded[field as keyof typeof loaded]
    )
  );
  if (props.task && !Object.keys(changed).length) {
    open.value = false;
    return;
  }
  saving.value = true;
  error.value = "";
  const request = props.task
    ? call("frappe.client.set_value", {
        doctype: TASK,
        name: props.task.name,
        fieldname: changed,
      })
    : call("frappe.client.insert", {
        doc: { doctype: TASK, ticket: ticketId.value, ...values },
      });
  request
    .then(() => {
      open.value = false;
      emit("saved");
    })
    .catch(
      (e: unknown) => (error.value = errorOf(e, __("Could not save the task")))
    )
    .finally(() => (saving.value = false));
}
</script>
