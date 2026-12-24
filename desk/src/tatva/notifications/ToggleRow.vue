<!-- One labelled switch, used by every row of the Notifications screens, as the CRM's NotificationToggleRow.vue. -->
<template>
  <div class="flex items-center justify-between gap-4 py-3">
    <div class="flex min-w-0 flex-col gap-1">
      <span
        class="text-base-medium"
        :class="disabled ? 'text-ink-gray-4' : 'text-ink-gray-8'"
      >
        {{ label }}
      </span>
      <span
        class="text-p-sm"
        :class="disabled ? 'text-ink-gray-4' : 'text-ink-gray-6'"
      >
        {{ description }}
      </span>
    </div>
    <Switch
      class="shrink-0"
      :aria-label="label"
      :model-value="modelValue"
      :disabled="disabled || locked"
      @update:model-value="(on: boolean) => emit('update:modelValue', on)"
    />
  </div>
</template>

<script setup lang="ts">
import { Switch } from "frappe-ui";

defineProps<{
  label: string;
  description: string;
  modelValue: boolean;
  disabled?: boolean; // greyed: something above it is off
  locked?: boolean; // the switch cannot move, and the words beside it say why
}>();
const emit = defineEmits<{ "update:modelValue": [on: boolean] }>();
</script>
