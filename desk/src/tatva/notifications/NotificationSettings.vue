<!-- My settings, Notifications, in Helpdesk's settings window. -->
<template>
  <SettingsLayoutBase
    :title="__('Notifications')"
    :description="
      __('Choose what Helpdesk tells you about, and how it reaches you.')
    "
  >
    <template #content><NotificationPreferences /></template>
  </SettingsLayoutBase>
</template>

<script setup lang="ts">
import SettingsLayoutBase from "@/components/layouts/SettingsLayoutBase.vue";
import { __ } from "@/translation";
import NotificationPreferences from "./NotificationPreferences.vue";
</script>
