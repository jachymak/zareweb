<script setup>
import { ref } from 'vue'
import { SAVE_ERROR, previewDietText } from './parentText'
import { nicknameOf } from '@shared/names'
import DietForm from './DietForm.vue'

// Food allergies on a child card (SPEC §3.1). Not filled in yet: a visible
// question with two answers — „ne, jí všechno“ saves at once, „ano“ opens the
// form — so parents of children who eat anything see they answer too. Filled in: one quiet line with „upravit“, so the card
// doesn't shout about it. The leaders' preview only explains.
const props = defineProps({
  member: { type: Object, required: true },
  diet: { type: Object, default: null }, // diets doc, null = not filled in
  saving: { type: Boolean, default: false },
  error: { type: Boolean, default: false },
  preview: { type: Boolean, default: false },
})
const emit = defineEmits(['save']) // text, or null = no restrictions

const open = ref(false)
const answer =
  'min-h-9 cursor-pointer rounded-full border-[1.5px] border-gold bg-gold-light px-4 py-1.5 text-[15px] whitespace-nowrap text-ink hover:bg-gold'
const notice = ref('')

function start() {
  if (props.preview) notice.value = previewDietText(nicknameOf(props.member))
  else open.value = true
}

function eatsAnything() {
  if (props.preview) notice.value = previewDietText(nicknameOf(props.member))
  else emit('save', null)
}

function save(text) {
  emit('save', text)
  open.value = false
}
</script>

<template>
  <div data-testid="diet">
    <DietForm
      v-if="open"
      :diet="diet"
      :with-none="!!diet"
      class="mt-3 border-t border-dashed border-[#d6ccb4] pt-3"
      @save="save"
      @cancel="open = false"
    />

    <p
      v-else-if="diet"
      class="m-0 mt-2.5 text-[13.5px] leading-snug text-muted-2"
      data-testid="diet-state"
    >
      jídlo: {{ diet.none ? 'bez omezení' : diet.text }}
      <button
        type="button"
        :disabled="saving"
        class="cursor-pointer border-0 bg-transparent p-0 pl-1 text-[13.5px] text-muted-2 underline decoration-[#c9bfa6] underline-offset-2 hover:text-ink disabled:cursor-default"
        @click="start"
      >
        {{ saving ? 'ukládá se…' : 'upravit' }}
      </button>
    </p>

    <div
      v-else
      class="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-dashed border-[#d6ccb4] pt-3"
    >
      <span class="flex-[1_1_100%] text-[14.5px] text-[#7a5408]" data-testid="diet-state">
        Má {{ nicknameOf(member) }} nějakou alergii nebo omezení v jídle?
      </span>
      <template v-if="saving">
        <span class="text-[14.5px] text-muted">ukládá se…</span>
      </template>
      <template v-else>
        <button
          type="button"
          :title="preview ? 'v náhledu se nic neuloží' : undefined"
          :class="answer"
          @click="eatsAnything"
        >
          ne, jí všechno
        </button>
        <button
          type="button"
          :title="preview ? 'v náhledu se nic neuloží' : undefined"
          :class="answer"
          @click="start"
        >
          ano
        </button>
      </template>
    </div>

    <p aria-live="polite" class="m-0 empty:hidden">
      <span v-if="notice" class="note-warm mt-2.5 block">{{ notice }}</span>
    </p>
    <p v-if="error" role="alert" class="m-0 mt-2 text-[14.5px] text-red">{{ SAVE_ERROR }}</p>
  </div>
</template>
