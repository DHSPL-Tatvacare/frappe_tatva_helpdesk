<!-- My settings, Notifications, in Helpdesk's settings window; a channel or quiet hours opens as its own screen with the window's back button. -->
<template>
  <SettingsLayoutBase
    :title="__('Notifications')"
    :description="
      screen === 'list'
        ? __('Choose how Helpdesk reaches you about your tickets and tasks.')
        : ''
    "
    :back-label="screen === 'list' ? undefined : SCREEN_TITLES[screen]"
    :on-back="() => (screen = 'list')"
  >
    <template #content>
      <NotificationPreferences v-model:screen="screen" />
    </template>
  </SettingsLayoutBase>
</template>

<script setup lang="ts">
import SettingsLayoutBase from "@/components/layouts/SettingsLayoutBase.vue";
import { __ } from "@/translation";
import { ref } from "vue";
import NotificationPreferences from "./NotificationPreferences.vue";
import { SCREEN_TITLES, type Screen } from "./notificationSettings";

const screen = ref<Screen>("list");
</script>
