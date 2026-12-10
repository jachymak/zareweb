<script setup>
import { ref } from 'vue'

// Editing a child's food allergies (SPEC §3.1, §4.8 Children): what the child
// can't eat, or „nemá žádné omezení“. Used on the child card and in Administration.
const props = defineProps({
  diet: { type: Object, default: null }, // diets doc, null = not filled in
  withNone: { type: Boolean, default: true }, // offer „nemá žádné omezení“
})
const emit = defineEmits(['save', 'cancel']) // save: text, or null = no restrictions

const text = ref(props.diet?.none ? '' : (props.diet?.text ?? ''))

const button =
  'min-h-9 cursor-pointer rounded-full border-[1.5px] px-4 py-1.5 text-[15px] whitespace-nowrap disabled:cursor-default'
</script>

<template>
  <form
    class="flex flex-wrap items-center gap-2"
    @submit.prevent="text.trim() && emit('save', text.trim())"
  >
    <input
      v-model="text"
      aria-label="Alergie a jídlo"
      placeholder="co nesmí jíst — např. bez lepku, ořechy"
      maxlength="300"
      class="min-h-9 min-w-0 flex-[1_1_100%] rounded-[3px] border-[1.5px] border-[#c9bfa6] bg-cream px-2.5 text-[15px]"
    />
    <button
      type="submit"
      :disabled="!text.trim()"
      :class="button"
      class="border-gold bg-gold text-ink enabled:hover:bg-[#d9982a] disabled:border-[#d6ccb4] disabled:bg-transparent disabled:text-muted-2"
    >
      uložit
    </button>
    <button
      v-if="withNone"
      type="button"
      :class="button"
      class="border-[#c9bfa6] bg-cream text-ink hover:border-ink"
      @click="emit('save', null)"
    >
      nemá žádné omezení
    </button>
    <button
      type="button"
      class="cursor-pointer border-0 bg-transparent p-1 text-[14px] text-muted underline"
      @click="emit('cancel')"
    >
      zpět
    </button>
  </form>
</template>
