<!-- The agent's notification settings: the channels, this device's push, each notice against bell, email and push, and how early reminders come; every change saves at once. -->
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
  <div v-else class="flex flex-col">
    <section>
      <h2 class="text-base-semibold text-ink-gray-9">
        {{ __("Channels") }}
      </h2>
      <div class="mt-2 divide-y divide-outline-gray-1">
        <ToggleRow
          :label="data.master.label"
          :description="
            __('Your bell, and every email and push alert sent from it.')
          "
          :model-value="data.master.enabled"
          @update:model-value="(on) => save(data!.master, on)"
        />
        <ToggleRow
          :label="data.email.label"
          :description="data.email.description"
          :model-value="data.email.enabled"
          :disabled="!data.master.enabled"
          @update:model-value="(on) => save(data!.email, on)"
        />
        <ToggleRow
          :label="data.push.label"
          :description="data.push.available ? data.push.description : NOT_ON"
          :model-value="data.push.enabled"
          :disabled="!data.master.enabled || !data.push.available"
          @update:model-value="(on) => save(data!.push, on)"
        />
        <ToggleRow
          v-if="channelOn.push"
          :label="__('Push on this device')"
          :description="deviceText"
          :model-value="pushDevice.state === 'on'"
          :disabled="
            ['off', 'unsupported', 'blocked', 'working'].includes(
              pushDevice.state
            )
          "
          @update:model-value="
            (on) => (on ? enableThisDevice() : disableThisDevice())
          "
        />
      </div>
    </section>

    <section class="mt-8">
      <h2 class="text-base-semibold text-ink-gray-9">
        {{ __("Notices") }}
      </h2>
      <table class="mt-2 w-full">
        <thead>
          <tr class="border-b border-outline-gray-1">
            <th scope="col">
              <span class="sr-only">{{ __("Notice") }}</span>
            </th>
            <th
              v-for="channel in CHANNELS"
              :key="channel.key"
              scope="col"
              class="w-12 py-2 sm:w-14 text-center text-sm font-normal text-ink-gray-5"
            >
              {{ channel.label }}
            </th>
          </tr>
        </thead>
        <tbody class="divide-y divide-outline-gray-1">
          <tr v-for="notice in data.grid" :key="notice.type">
            <th scope="row" class="py-3 pe-4 text-start font-normal">
              <span class="block text-base-medium text-ink-gray-8">
                {{ notice.label }}
              </span>
              <span class="mt-1 block text-p-sm text-ink-gray-6">
                {{ notice.available ? notice.description : NOT_ON }}
              </span>
            </th>
            <td v-for="channel in CHANNELS" :key="channel.key">
              <!-- The whole cell is the target, a finger wide on a phone. -->
              <component
                :is="notice[channel.key] ? 'label' : 'div'"
                class="mx-auto flex size-11 items-center justify-center sm:size-8"
              >
                <Checkbox
                  v-if="notice[channel.key]"
                  :aria-label="`${notice.label}: ${channel.label}`"
                  :model-value="notice[channel.key]!.enabled"
                  :disabled="!channelOn[channel.key] || !notice.available"
                  @update:model-value="
                    (on: boolean) => save(notice[channel.key]!, on)
                  "
                />
                <Tooltip
                  v-else-if="channel.key === 'bell'"
                  :text="__('Always shown in your bell')"
                >
                  <span
                    class="lucide-check size-4 text-ink-gray-5"
                    role="img"
                    :aria-label="__('Always shown in your bell')"
                  />
                </Tooltip>
              </component>
            </td>
          </tr>
        </tbody>
      </table>
    </section>

    <section class="mt-8">
      <h2 class="text-base-semibold text-ink-gray-9">
        {{ __("Reminders") }}
      </h2>
      <div class="mt-2 divide-y divide-outline-gray-1">
        <div
          v-for="reminder in reminders"
          :key="reminder.time.fieldname"
          class="flex items-center justify-between gap-4 py-3"
        >
          <div class="flex min-w-0 flex-col gap-1">
            <span class="text-base-medium text-ink-gray-8">
              {{ reminder.label }}
            </span>
            <span class="text-p-sm text-ink-gray-6">
              {{ reminder.hint }}
            </span>
          </div>
          <Select
            class="w-32 shrink-0"
            :aria-label="reminder.label"
            :options="reminder.time.options"
            :model-value="reminder.time.value"
            :disabled="!data.master.enabled"
            @update:model-value="
              (value: string) => save(reminder.time, value, 'value')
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
import { Checkbox, Select, Skeleton, toast, Tooltip } from "frappe-ui";
import { computed } from "vue";
import LucideBell from "~icons/lucide/bell";
import {
  notificationSettings,
  saveRequest,
  type LeadTime,
  type NotificationSettingsData,
} from "./notificationSettings";
import { disableThisDevice, enableThisDevice, pushDevice } from "./push";
import ToggleRow from "./ToggleRow.vue";

const settings = notificationSettings();
if (!settings.fetched && !settings.loading) settings.fetch();
const data = computed(
  () => settings.data as NotificationSettingsData | undefined
);

const NOT_ON = __("Not switched on for your team");
const CHANNELS = [
  { key: "bell", label: __("Bell") },
  { key: "email", label: __("Email") },
  { key: "push", label: __("Push") },
] as const;
// A channel's ticks count only while it is on; the bell's own switch is System notifications.
const channelOn = computed(() => {
  const d = data.value;
  const on = !!d?.master.enabled;
  return {
    bell: on,
    email: on && !!d?.email.enabled,
    push: on && !!d?.push.enabled && !!d?.push.available,
  };
});

// What each state of this browser means to the agent; push.ts keeps the state.
const DEVICE_TEXT: Record<string, string> = {
  off: __("Tick a notice under Push below to get alerts here."),
  unsupported: __(
    "This browser cannot show alerts. On iPhone, add Helpdesk to your Home Screen and open it from there."
  ),
  ask: __("Turn on, then Allow when your browser asks."),
  declined: __("Off on this device. Turn on to get alerts here."),
  blocked: __(
    "Blocked by this browser. Allow notifications for this site in its settings, then reload."
  ),
  working: __("Setting up alerts on this device…"),
  on: __("Alerts arrive here, even when Helpdesk is closed."),
};
const deviceText = computed(() =>
  pushDevice.state === "failed"
    ? __("Could not set up alerts: {0}", [pushDevice.error])
    : DEVICE_TEXT[pushDevice.state]
);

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
        "How long work waits with nobody here to take it before you hear."
      ),
    },
  ].filter((r): r is typeof r & { time: LeadTime } => !!r.time)
);

// A change shows at once; saves run in the order made, and only the last answer is applied, so a quick second change never snaps back.
const saver = saveRequest();
let queue: Promise<unknown> = Promise.resolve();
let latest = 0;
function save(row: any, value: unknown, key = "enabled") {
  const before = row[key];
  row[key] = value;
  const turn = ++latest;
  queue = queue
    .then(() => saver.submit({ [row.fieldname]: value }))
    .then((stored: NotificationSettingsData) => {
      if (turn === latest) settings.setData(stored);
    })
    .catch((e: unknown) => {
      row[key] = before;
      toast.error(errorOf(e, __("Could not save. Try again.")));
    });
}
</script>
