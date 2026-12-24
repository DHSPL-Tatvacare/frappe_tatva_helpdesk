<!-- Quiet hours, as the CRM's: the agent's own From, To and days, in their time zone; no push or email inside them, the bell unaffected. -->
<template>
  <section class="divide-y divide-outline-gray-1">
    <ToggleRow
      :label="__('Quiet hours')"
      :description="
        usable
          ? __(
              'No push or email in these hours. Your bell still shows everything, and email arrives when they end.'
            )
          : quiet.available
          ? SYSTEM_OFF
          : NOT_ON
      "
      :model-value="quiet.on"
      :disabled="!usable"
      @update:model-value="toggle"
    />
    <template v-if="quiet.on && usable">
      <div class="flex gap-3 py-3">
        <div
          v-for="edge in EDGES"
          :key="edge.field"
          class="flex min-w-0 flex-1 flex-col gap-1.5 text-p-sm text-ink-gray-6"
        >
          {{ edge.label }}
          <!-- The phone's own time wheel in the sheet; frappe-ui's list on desktop. -->
          <FormControl
            v-if="isMobileView"
            type="time"
            :aria-label="edge.label"
            :model-value="quiet[edge.key]"
            @update:model-value="(value: string) => setEdge(edge, value)"
          />
          <TimePicker
            v-else
            :aria-label="edge.label"
            :model-value="quiet[edge.key]"
            :interval="30"
            @update:model-value="(value: string) => setEdge(edge, value)"
          />
        </div>
      </div>
      <div class="flex flex-col gap-2 py-3">
        <span class="text-p-sm text-ink-gray-6">{{ __("Days") }}</span>
        <div class="flex flex-wrap gap-2">
          <button
            v-for="day in QUIET_WEEK"
            :key="day"
            type="button"
            class="size-8 shrink-0 rounded-full text-sm-medium"
            :class="
              quiet.days.includes(day)
                ? 'bg-surface-gray-7 text-ink-base'
                : 'bg-surface-gray-3 text-ink-gray-6 hover:bg-surface-gray-4'
            "
            :title="__(day)"
            :aria-label="__(day)"
            :aria-pressed="quiet.days.includes(day)"
            @click="toggleDay(day)"
          >
            {{ __(day).slice(0, 1) }}
          </button>
        </div>
      </div>
      <p class="py-3 text-p-sm text-ink-gray-6">
        {{ __("Times are in your time zone: {0}.", [quiet.time_zone]) }}
      </p>
    </template>
  </section>
</template>

<script setup lang="ts">
import { useScreenSize } from "@/composables/screen";
import { __ } from "@/translation";
import { FormControl, TimePicker } from "frappe-ui";
import { computed } from "vue";
import {
  NOT_ON,
  QUIET_WEEK,
  SYSTEM_OFF,
  type NotificationSettingsData,
  type SaveValues,
} from "./notificationSettings";
import ToggleRow from "./ToggleRow.vue";

const props = defineProps<{
  data: NotificationSettingsData;
  save: SaveValues;
}>();
const { isMobileView } = useScreenSize();

const EDGES = [
  { key: "from", field: "quiet_from", label: __("From") },
  { key: "to", field: "quiet_to", label: __("To") },
] as const;

const quiet = computed(() => props.data.quiet);
const usable = computed(
  () => props.data.master.enabled && quiet.value.available
);

// On starts the common night every day, which the agent then edits; off clears the hours.
function toggle(on: boolean) {
  props.save(
    on
      ? { quiet_from: "21:00", quiet_to: "07:00", quiet_days: QUIET_WEEK }
      : { quiet_from: null, quiet_to: null }
  );
}

function setEdge(edge: typeof EDGES[number], value: string) {
  if (value && value !== quiet.value[edge.key])
    props.save({ [edge.field]: value });
}

function toggleDay(day: string) {
  const picked = QUIET_WEEK.filter(
    (d) => quiet.value.days.includes(d) !== (d === day)
  );
  // The last day stays: turning quiet hours off is the switch's job.
  if (picked.length) props.save({ quiet_days: picked });
}
</script>
