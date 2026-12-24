<!-- One channel's screen (Bell, Email or Push), as the CRM's: its switch (the bell has none), this device for push, and the notices it carries. -->
<template>
  <div class="flex flex-col gap-6">
    <section v-if="channel !== 'bell'" class="divide-y divide-outline-gray-1">
      <ToggleRow
        :label="data[channel].label"
        :description="systemOn ? data[channel].description : SYSTEM_OFF"
        :model-value="data[channel].enabled"
        :disabled="!systemOn"
        @update:model-value="(on) => saveSetting(data[channel as 'email' | 'push'], on)"
      />
      <ToggleRow
        v-if="channel === 'push' && channelOn"
        :label="__('This device')"
        :description="deviceText"
        :model-value="pushDevice.state === 'on'"
        :locked="LOCKED.includes(pushDevice.state)"
        @update:model-value="
          (on) => (on ? enableThisDevice() : disableThisDevice())
        "
      />
    </section>
    <section>
      <h2 class="py-2 text-sm text-ink-gray-5">{{ HEADINGS[channel] }}</h2>
      <div
        class="divide-y divide-outline-gray-1 border-t border-outline-gray-1"
      >
        <ToggleRow
          v-for="row in rows"
          :key="row.type"
          :label="row.label"
          :description="row.available ? row.description : NOT_ON"
          :model-value="row[channel]!.enabled"
          :disabled="!channelOn || !row.available"
          @update:model-value="(on) => saveSetting(row[channel]!, on)"
        />
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { __ } from "@/translation";
import { computed } from "vue";
import {
  NOT_ON,
  SYSTEM_OFF,
  type Channel,
  type NotificationSettingsData,
  type SaveSetting,
} from "./notificationSettings";
import { disableThisDevice, enableThisDevice, pushDevice } from "./push";
import ToggleRow from "./ToggleRow.vue";

const props = defineProps<{
  channel: Channel;
  data: NotificationSettingsData;
  saveSetting: SaveSetting;
}>();

const systemOn = computed(() => props.data.master.enabled);
// The bell has no switch of its own: System notifications is its switch.
const channelOn = computed(
  () =>
    systemOn.value &&
    (props.channel === "bell" || props.data[props.channel].enabled)
);
const rows = computed(() =>
  props.data.grid.filter((row) => row[props.channel])
);

const HEADINGS = {
  bell: __("Show in my bell"),
  email: __("Email me about"),
  push: __("Push me about"),
};
const LOCKED = ["unsupported", "blocked", "working"];
// What each state of this browser means to the agent; push.ts keeps the state.
const DEVICE_TEXT: Record<string, string> = {
  off: __("Tick a notice below to get alerts here."),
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
</script>
