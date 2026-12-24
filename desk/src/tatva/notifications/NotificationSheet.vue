<!-- The same notification settings on a phone, where Helpdesk has no settings window; the mobile menu opens it, and it keeps one height on every screen. -->
<template>
  <BottomSheet
    v-model:open="notificationSheetOpen"
    :title="SCREEN_TITLES[screen]"
  >
    <div class="min-h-[75dvh] px-4 pb-8">
      <Button
        v-if="screen !== 'list'"
        class="-ms-2 mb-2"
        variant="ghost"
        icon-left="lucide-chevron-left"
        :label="SCREEN_TITLES.list"
        @click="screen = 'list'"
      />
      <NotificationPreferences v-model:screen="screen" />
    </div>
  </BottomSheet>
</template>

<script setup lang="ts">
import { BottomSheet, Button } from "frappe-ui";
import { ref, watch } from "vue";
import NotificationPreferences from "./NotificationPreferences.vue";
import {
  notificationSheetOpen,
  SCREEN_TITLES,
  type Screen,
} from "./notificationSettings";

const screen = ref<Screen>("list");
watch(notificationSheetOpen, (open) => open && (screen.value = "list"));
</script>
