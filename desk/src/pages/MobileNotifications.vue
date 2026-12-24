<template>
  <LayoutHeader>
    <template #left-header>
      <Breadcrumbs
        :items="[
          { label: __('Notifications'), route: { name: 'Notifications' } },
        ]"
      />
    </template>
    <template #right-header>
      <Tooltip :text="__('Mark all as read')">
        <div>
          <Button
            :label="__('Mark all as read')"
            @click="() => controller.markAllAsRead()"
          >
            <template #prefix>
              <LucideCheckCheck class="h-4 w-4" />
            </template>
          </Button>
        </div>
      </Tooltip>
    </template>
  </LayoutHeader>
  <!-- TATVA: the desktop bell's own body -->
  <NotificationList />
</template>
<script setup lang="ts">
import LayoutHeader from "@/components/LayoutHeader.vue";
import { useNotificationStore } from "@/stores/notification";
import NotificationList from "@/tatva/notifications/NotificationList.vue"; // TATVA
import { __ } from "@/translation";
import { Breadcrumbs, Tooltip } from "frappe-ui";

const { controller } = useNotificationStore();
</script>
