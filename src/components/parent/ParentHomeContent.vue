<script setup>
import { computed, nextTick, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useParentArea } from '@/composables/useParentArea'
import ChildCards from './ChildCards.vue'
import EventCalendar from './EventCalendar.vue'
import LeaderContacts from './LeaderContacts.vue'
import NewsSection from './NewsSection.vue'
import ParentGreeting from './ParentGreeting.vue'
import PhotoAlbums from './PhotoAlbums.vue'
import SignUpSection from './SignUpSection.vue'
import { LOAD_ERROR } from './parentText'

// Body of the parent home (SPEC §3.1), shared by the parent's own page and the
// leaders' preview (§4.7). In the preview (`previewOf` = the previewed child's
// id) nothing is saved and poster links keep the preview.
const props = defineProps({
  loadChildren: { type: Function, required: true },
  previewOf: { type: String, default: '' },
})

const {
  today,
  loading,
  loadError,
  children,
  troops,
  settings,
  webAdmin,
  events,
  relevantNews,
  relevantAlbums,
  albumOf,
  signUpEvents,
  nearestEvent,
  childStats,
  leaderContacts,
  organizersOf,
  participantOf,
  saving,
  signUpErrors,
  toggleSignUp,
  excusing,
  excuseErrors,
  setExcused,
  dietSaving,
  dietErrors,
  saveDiet,
} = useParentArea(props.loadChildren)

const posterQuery = computed(() => (props.previewOf ? { nahled: props.previewOf } : {}))

// Scroll to the anchor (e.g. #vypravnik from the poster) once the page has content.
const route = useRoute()
watch(loading, async (isLoading) => {
  if (isLoading || !route.hash) return
  await nextTick()
  document.querySelector(route.hash)?.scrollIntoView()
})

const section = 'mx-auto max-w-[960px] px-4 sm:px-6'
</script>

<template>
  <main>
    <p v-if="loading" :class="section" class="pt-10 font-hand text-2xl text-muted">načítám…</p>
    <p v-else-if="loadError" role="alert" :class="section" class="pt-10 text-red">
      {{ LOAD_ERROR }}
    </p>
    <template v-else>
      <div :class="section" class="pt-[30px]">
        <ParentGreeting :today="today" :nearest-event="nearestEvent" />
      </div>

      <div :class="section" class="pt-[22px]">
        <ChildCards
          v-if="children.length"
          :stats="childStats"
          :settings="settings"
          :web-admin="webAdmin"
          :excusing="excusing"
          :excuse-errors="excuseErrors"
          :preview="!!previewOf"
          :diet-saving="dietSaving"
          :diet-errors="dietErrors"
          @excuse="setExcused"
          @diet="saveDiet"
        />
        <p v-else class="m-0 text-[16px] text-muted">
          K účtu nemáte přiřazené žádné dítě, a tak tu vidíte akce, aktuality a fotky obou oddílů.
        </p>
      </div>

      <div :class="section" class="pt-[30px]">
        <svg
          viewBox="0 0 900 34"
          preserveAspectRatio="none"
          class="block h-[34px] w-full"
          fill="none"
          stroke="var(--color-trail)"
          stroke-width="2.6"
          stroke-linecap="round"
          stroke-dasharray="2 12"
          aria-hidden="true"
        >
          <path
            d="M20 24 C200 6 380 30 560 16 C700 5 810 26 884 12"
            vector-effect="non-scaling-stroke"
          />
        </svg>
      </div>

      <div :class="section" class="pt-2">
        <NewsSection :news="relevantNews" />
      </div>

      <div class="mt-9 border-y-2 border-[#e0d3af] bg-[#f6efdc]">
        <div :class="section" class="pt-[30px] pb-[38px]">
          <SignUpSection
            :events="signUpEvents"
            :children="children"
            :today="today"
            :organizers-of="organizersOf"
            :participant-of="participantOf"
            :saving="saving"
            :errors="signUpErrors"
            :preview="!!previewOf"
            :poster-query="posterQuery"
            @toggle="toggleSignUp"
          />
        </div>
      </div>

      <div :class="section" class="pt-[34px]">
        <PhotoAlbums :albums="relevantAlbums.slice(0, 4)" :today="today" :query="posterQuery" />
      </div>

      <div id="vypravnik" :class="section" class="pt-10">
        <EventCalendar
          :events="events"
          :children="children"
          :troops="troops"
          :today="today"
          :organizers-of="organizersOf"
          :participant-of="participantOf"
          :album-of="albumOf"
          :query="posterQuery"
        />
      </div>

      <div :class="section" class="pt-[42px]">
        <LeaderContacts :contacts="leaderContacts" :initial-group="troops[0] ?? 'vlc'" />
      </div>
    </template>
  </main>
</template>
