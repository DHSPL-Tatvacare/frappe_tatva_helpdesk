<!-- One labelled switch of the Notifications page, laid out as Helpdesk's own settings rows are. -->
<template>
  <div class="flex items-center justify-between gap-4 py-3">
    <div class="flex min-w-0 flex-col gap-1">
      <span class="text-base-medium text-ink-gray-8">{{ label }}</span>
      <span class="text-p-sm text-ink-gray-6">{{ description }}</span>
    </div>
    <Switch
      class="shrink-0"
      :aria-label="label"
      :model-value="modelValue"
      :disabled="disabled"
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
  disabled?: boolean;
}>();
const emit = defineEmits<{ "update:modelValue": [on: boolean] }>();
</script>
