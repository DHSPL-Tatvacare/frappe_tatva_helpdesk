<!-- The bell's body, as the CRM's tatva/NotificationList.vue: read state and type filters, day groups, Load more and the empty states, for the desktop panel and the phone's page alike. -->
<template>
  <div class="flex min-h-0 flex-1 flex-col text-ink-gray-9">
    <div
      class="flex items-center justify-between gap-2 border-b border-outline-gray-1 px-4 py-2.5"
    >
      <TabButtons v-model="store.readFilter" :options="READ_STATES" />
      <Dropdown v-if="typeCounts.length > 1" :options="typeOptions" align="end">
        <Button
          variant="ghost"
          size="sm"
          :label="typeLabel"
          icon-right="lucide-chevron-down"
        />
      </Dropdown>
    </div>
    <div
      v-if="groups.length || olderUnread"
      class="min-h-0 flex-1 overflow-auto text-base"
    >
      <div v-for="group in groups" :key="group.key">
        <div
          class="sticky top-0 z-10 bg-surface-gray-1 px-4 py-1 text-sm text-ink-gray-5"
        >
          {{ group.label }}
        </div>
        <div class="divide-y divide-outline-gray-1">
          <component
            :is="n.route ? RouterLink : n.link ? 'a' : 'button'"
            v-for="n in group.items"
            :key="n.name"
            v-bind="n.route ? { to: n.route } : n.link ? { href: n.link } : {}"
            class="flex w-full items-start gap-2.5 px-4 py-2.5 text-start hover:bg-surface-gray-2"
            @click="controller.markAsRead(n.name)"
          >
            <span class="mt-1 flex shrink-0 items-center gap-2.5">
              <span
                class="size-[5px] rounded-full"
                :class="n.read ? 'bg-transparent' : 'bg-surface-gray-7'"
              />
              <span v-if="!n.read" class="sr-only">{{ __("Unread") }}</span>
              <UserAvatar :name="n.from" size="lg" />
            </span>
            <span class="min-w-0">
              <span class="mb-2 block break-words leading-5 text-ink-gray-5">
                {{ n.text }}
              </span>
              <span class="block text-sm text-ink-gray-5">
                {{ __(timeAgo(n.creation)) }}
              </span>
            </span>
          </component>
        </div>
      </div>
      <div v-if="controller.hasNextPage" class="p-3">
        <Button
          class="w-full"
          :label="__('Load more')"
          :loading="loadingMore"
          @click="loadMore"
        />
      </div>
    </div>
    <div v-else-if="!controller.loading" class="relative min-h-60 flex-1">
      <EmptyState variant="badge" :icon="LucideBell" v-bind="empty" />
    </div>
  </div>
</template>

<script setup lang="ts">
import EmptyState from "@/components/EmptyState.vue";
import UserAvatar from "@/components/UserAvatar.vue";
import { useNotificationStore } from "@/stores/notification";
import { __ } from "@/translation";
import { timeAgo } from "@/utils";
import { Button, Dropdown, TabButtons } from "frappe-ui";
import { computed } from "vue";
import { RouterLink } from "vue-router";
import LucideBell from "~icons/lucide/bell";
import { useTray } from "./tray";

const { controller, groups, loadingMore, loadMore, typeCounts, typeFilter } =
  useTray();
const store = useNotificationStore();

const READ_STATES = [
  { label: __("Unread"), value: "unread" },
  { label: __("All"), value: "all" },
];
// Every loaded row was read here, and the server still has more.
const olderUnread = computed(
  () =>
    controller.hasNextPage &&
    !controller.loading &&
    !controller.error &&
    controller.unreadCount > 0
);

const typeOptions = computed(() => [
  { label: __("All types"), onClick: () => (typeFilter.value = null) },
  ...typeCounts.value.map((t) => ({
    label: `${__(t.type)} · ${t.count}`,
    onClick: () => (typeFilter.value = t.type),
  })),
]);
const typeLabel = computed(() => {
  const chosen = typeCounts.value.find((t) => t.type === typeFilter.value);
  return chosen ? `${__(chosen.type)} · ${chosen.count}` : __("All types");
});

const empty = computed(() => {
  if (controller.error)
    return {
      title: __("Could not load your notifications"),
      description: __("Check your connection and try again."),
    };
  if (store.readFilter === "unread")
    return {
      title: __("You're all caught up"),
      description: __(
        "No unread notifications. Switch to All to see earlier ones."
      ),
    };
  return {
    title: __("No notifications"),
    description: __("You have no notifications yet."),
  };
});
</script>
