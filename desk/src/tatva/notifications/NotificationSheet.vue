<!-- The same notification settings on a phone, where Helpdesk has no settings window; the mobile menu opens it. -->
<template>
  <BottomSheet
    v-model:open="notificationSheetOpen"
    :title="__('Notifications')"
  >
    <div class="px-4 pb-8"><NotificationPreferences /></div>
  </BottomSheet>
</template>

<script setup lang="ts">
import { __ } from "@/translation";
import { BottomSheet } from "frappe-ui";
import NotificationPreferences from "./NotificationPreferences.vue";
import { notificationSheetOpen } from "./notificationSettings";
</script>
