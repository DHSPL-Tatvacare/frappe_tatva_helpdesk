<template>
  <span
    v-if="notificationStore.visible"
    ref="target"
    class="fixed z-10 h-screen overflow-auto bg-surface-base notifications-panel"
    :style="{
      'box-shadow': '8px 0px 8px rgba(0, 0, 0, 0.1)',
      'max-width': '350px',
      'min-width': '350px',
      'inset-inline-start': sidebarStore.width,
    }"
  >
    <!-- TATVA: the CRM bell's header and body, over this app's own store -->
    <div class="flex h-full flex-col">
      <div
        class="flex items-center gap-2 border-b border-outline-gray-1 px-4 py-2.5"
      >
        <span class="text-md font-medium">{{ __("Notifications") }}</span>
        <Badge
          v-if="controller.unreadCount"
          :label="String(controller.unreadCount)"
          theme="blue"
        />
        <div class="ms-auto flex gap-1">
          <Button
            v-if="controller.unreadCount"
            variant="ghost"
            size="sm"
            :tooltip="markAllLabel"
            :aria-label="markAllLabel"
            :icon="LucideCheckCheck"
            @click="controller.markAllAsRead()"
          />
          <Button
            variant="ghost"
            size="sm"
            :tooltip="__('Close')"
            :aria-label="__('Close')"
            :icon="LucideX"
            @click="notificationStore.toggle()"
          />
        </div>
      </div>
      <NotificationList />
    </div>
  </span>
</template>

<script setup lang="ts">
import { useNotificationStore } from "@/stores/notification";
import { useSidebarStore } from "@/stores/sidebar";
import { __ } from "@/translation";
import { onClickOutside, useEventListener } from "@vueuse/core";
import { Badge, Button } from "frappe-ui";
import { computed, ref } from "vue";
import LucideCheckCheck from "~icons/lucide/check-check";
import LucideX from "~icons/lucide/x";
import NotificationList from "@/tatva/notifications/NotificationList.vue"; // TATVA

const notificationStore = useNotificationStore();
const controller = notificationStore.controller;
const sidebarStore = useSidebarStore();
const target = ref(null);
// TATVA: on Unread, reading them all empties the panel, as the CRM words it
const markAllLabel = computed(() =>
  notificationStore.readFilter === "unread"
    ? __("Clear all")
    : __("Mark all as read")
);

// An open menu makes the page inert, so its dismiss click lands outside the
// panel; the menu is gone by click time, so note it on pointerdown.
let menuWasOpen = false;
useEventListener(
  window,
  "pointerdown",
  () => (menuWasOpen = !!document.querySelector("[role='menu']")),
  { capture: true }
);

onClickOutside(
  target,
  () => {
    if (menuWasOpen) return;
    if (notificationStore.visible) {
      notificationStore.toggle();
    }
  },
  {
    ignore: ["#notifications-btn"],
  }
);
</script>
<style lang="css">
[dir="rtl"] .notifications-panel {
  box-shadow: -8px 0px 8px rgba(0, 0, 0, 0.1) !important;
}
</style>
