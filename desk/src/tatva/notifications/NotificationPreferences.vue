<!-- The agent's notification settings, as the CRM's: the master, one line per channel and for quiet hours that opens its own screen, and the reminder times; every change saves at once. -->
<template>
  <div v-if="!data && !settings.error" class="flex flex-col gap-4">
    <Skeleton v-for="n in 6" :key="n" class="h-9 w-full rounded" />
  </div>
  <div v-else-if="!data" class="relative flex min-h-60 flex-1 flex-col">
    <EmptyState
      :icon="LucideBell"
      :title="__('Could not load your notification settings')"
      :description="
        errorOf(settings.error, __('Check your connection and try again.'))
      "
      :actions="[{ label: __('Try again'), onClick: () => settings.reload() }]"
    />
  </div>
  <QuietHours v-else-if="screen === 'quiet'" :data="data" :save="saveValues" />
  <NotificationChannel
    v-else-if="screen !== 'list'"
    :channel="screen"
    :data="data"
    :save-setting="saveSetting"
  />
  <div v-else class="flex flex-col gap-6">
    <ToggleRow
      :label="data.master.label"
      :description="
        __('Your bell, and every email and push alert sent from it.')
      "
      :model-value="data.master.enabled"
      @update:model-value="(on) => saveSetting(data!.master, on)"
    />

    <section v-for="group in groups" :key="group.title">
      <h2 class="py-2 text-sm text-ink-gray-5">{{ group.title }}</h2>
      <div
        class="divide-y divide-outline-gray-1 border-t border-outline-gray-1"
      >
        <button
          v-for="line in group.lines"
          :key="line.screen"
          type="button"
          class="flex w-full items-center justify-between gap-3 py-3 text-start"
          :class="line.opens ? 'hover:bg-surface-gray-2' : 'cursor-default'"
          :disabled="!line.opens"
          @click="screen = line.screen"
        >
          <span
            class="shrink-0 text-base-medium"
            :class="line.opens ? 'text-ink-gray-8' : 'text-ink-gray-4'"
          >
            {{ line.label }}
          </span>
          <span class="flex min-w-0 items-center gap-2">
            <span class="truncate text-p-sm text-ink-gray-5">
              {{ line.summary }}
            </span>
            <span
              v-if="line.opens"
              class="lucide-chevron-right size-4 shrink-0 text-ink-gray-5 rtl:rotate-180"
              aria-hidden="true"
            />
          </span>
        </button>
      </div>
    </section>

    <section>
      <h2 class="py-2 text-sm text-ink-gray-5">{{ __("Reminders") }}</h2>
      <div
        class="divide-y divide-outline-gray-1 border-t border-outline-gray-1"
      >
        <div
          v-for="reminder in reminders"
          :key="reminder.time.fieldname"
          class="flex items-center justify-between gap-4 py-3"
        >
          <div class="flex min-w-0 flex-col gap-1">
            <span
              class="text-base-medium"
              :class="masterOn ? 'text-ink-gray-8' : 'text-ink-gray-4'"
            >
              {{ reminder.label }}
            </span>
            <span
              class="text-p-sm"
              :class="masterOn ? 'text-ink-gray-6' : 'text-ink-gray-4'"
            >
              {{ masterOn ? reminder.hint : SYSTEM_OFF }}
            </span>
          </div>
          <Select
            class="w-32 shrink-0"
            :aria-label="reminder.label"
            :options="reminder.time.options"
            :model-value="reminder.time.value"
            :disabled="!masterOn"
            @update:model-value="
              (value: string) => saveSetting(reminder.time, value, 'value')
            "
          />
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import EmptyState from "@/components/EmptyState.vue";
import { errorOf } from "@/tatva/tasks/ticketTasks";
import { __ } from "@/translation";
import { Select, Skeleton, toast } from "frappe-ui";
import { computed } from "vue";
import LucideBell from "~icons/lucide/bell";
import NotificationChannel from "./NotificationChannel.vue";
import {
  NOT_ON,
  notificationSettings,
  QUIET_WEEK,
  saveRequest,
  SYSTEM_OFF,
  type Channel,
  type LeadTime,
  type NotificationSettingsData,
  type Screen,
} from "./notificationSettings";
import { pushDevice } from "./push";
import QuietHours from "./QuietHours.vue";
import ToggleRow from "./ToggleRow.vue";

// Held by the window or sheet around it, whose title and back button follow it.
const screen = defineModel<Screen>("screen", { required: true });

const settings = notificationSettings();
if (!settings.fetched && !settings.loading) settings.fetch();
const data = computed(
  () => settings.data as NotificationSettingsData | undefined
);
const masterOn = computed(() => !!data.value?.master.enabled);

// One line per screen it opens: its state in a few words, and whether it opens.
const groups = computed(() => {
  const { bell, email, push, quiet } = data.value!;
  // The bell lists only the notices we write, so it opens once the team's notices are switched on.
  const bellReady = data.value!.grid.some((row) => row.bell && row.available);
  const line = (
    to: Exclude<Screen, "list">,
    label: string,
    ready: boolean,
    state: () => string
  ) => ({
    screen: to,
    label,
    opens: masterOn.value && ready,
    summary: !ready ? NOT_ON : !masterOn.value ? SYSTEM_OFF : state(),
  });
  return [
    {
      title: __("Channels"),
      lines: [
        line("bell", bell.label, bellReady, () =>
          __("{0} notices", [ticked("bell")])
        ),
        line("email", email.label, true, () =>
          email.enabled ? __("On · {0} notices", [ticked("email")]) : __("Off")
        ),
        line("push", push.label, !!push.available, () => {
          if (!push.enabled) return __("Off");
          return pushDevice.state === "on"
            ? __("On · this device")
            : __("On · not on this device");
        }),
      ],
    },
    {
      title: __("Quiet hours"),
      lines: [
        line("quiet", __("Quiet hours"), quiet.available, () =>
          quiet.on
            ? `${quiet.from} – ${quiet.to} · ${daysSummary(quiet.days)}`
            : __("Off")
        ),
      ],
    },
  ];
});

const ticked = (channel: Channel) =>
  data.value!.grid.filter((row) => row.available && row[channel]?.enabled)
    .length;

function daysSummary(days: string[]) {
  if (days.length === 7) return __("Every day");
  if (days.join() === QUIET_WEEK.slice(0, 5).join()) return __("Mon–Fri");
  return days.map((d) => __(d).slice(0, 3)).join(", ");
}

const reminders = computed(() =>
  [
    {
      time: data.value?.lead,
      label: __("Task due soon"),
      hint: __("How early you hear before a task falls due."),
    },
    {
      time: data.value?.moving_lead,
      label: __("Work moving soon"),
      hint: __(
        "How early you hear before an unworked ticket moves to someone else."
      ),
    },
    {
      time: data.value?.waiting_lead,
      label: __("Work waiting"),
      hint: __(
        "How long work waits with nobody here to take it before you hear. Managers only."
      ),
    },
  ].filter((r): r is typeof r & { time: LeadTime } => !!r.time)
);

// Saves run in the order made, and only the last answer is applied, so a quick second change never snaps back.
const saver = saveRequest();
let queue: Promise<unknown> = Promise.resolve();
let latest = 0;
function saveValues(values: Record<string, unknown>, undo = () => {}) {
  const turn = ++latest;
  queue = queue
    .then(() => saver.submit(values))
    .then((stored: NotificationSettingsData) => {
      if (turn === latest) settings.setData(stored);
    })
    .catch((e: unknown) => {
      undo();
      toast.error(errorOf(e, __("Could not save. Try again.")));
    });
}

function saveSetting(row: any, value: unknown, key = "enabled") {
  const before = row[key];
  row[key] = value; // shows at once
  saveValues({ [row.fieldname]: value }, () => (row[key] = before));
}
</script>
