<script setup>
import { computed, nextTick, onUnmounted, ref, watch } from 'vue'
import { eventEmailState } from '@shared/events'
import { deletePosterImage, getPoster, savePoster, uploadPosterImage } from '@/services/events'
import { useEmailEnabled } from '@/composables/useEmailEnabled'
import FormField from '@/components/form/FormField.vue'
import { LOAD_ERROR, SAVE_ERROR } from '@/components/parent/parentText'
import PackingList from './PackingList.vue'
import { posterImageBlob } from './posterImage'
import { noEmailNote } from './eventsText'

// Poster editor (SPEC §4.3): saved with „uložit“ together with the price and
// whether parents see it. Reports unsaved changes through `dirty` and emits
// `loaded` once the form is shown.
const props = defineProps({
  event: { type: Object, required: true },
  templates: { type: Array, required: true },
  today: { type: String, required: true },
})
const dirty = defineModel('dirty', { type: Boolean, default: false })
const emit = defineEmits(['loaded'])

const EMPTY = {
  intro: '',
  destination: '',
  mapUrl: '',
  meetAtPamatnik: '',
  meetAtMainStation: '',
  meetElsewhere: '',
  returnAtMainStation: '',
  returnAtPamatnik: '',
  returnElsewhere: '',
  food: '',
  packingTemplateId: null,
  packingItems: [],
  note: '',
  image: null, // { path, url, width, height }; a picked one has `blob` instead of `path` until saved
}

const loading = ref(true)
const loadError = ref(false)
const form = ref({ ...EMPTY })
const price = ref('')
const publish = ref(false)
let saved = '' // snapshot of the saved state
let savedImagePath = null

const snapshot = () => JSON.stringify([form.value, price.value, publish.value])

async function load() {
  loading.value = true
  loadError.value = false
  setImage(null)
  try {
    const content = await getPoster(props.event.id)
    form.value = { ...EMPTY, ...content, packingItems: [...(content?.packingItems ?? [])] }
    price.value = props.event.price == null ? '' : String(props.event.price)
    publish.value = props.event.posterStatus === 'published'
    savedImagePath = content?.image?.path ?? null
    imageError.value = ''
    saved = snapshot()
  } catch (e) {
    console.error('Loading the poster failed', e)
    loadError.value = true
  } finally {
    loading.value = false
  }
  await nextTick()
  emit('loaded')
}
watch(() => props.event.id, load, { immediate: true })

watch([form, price, publish], () => (dirty.value = !loading.value && snapshot() !== saved), {
  deep: true,
})

// Publishing for the first time e-mails parents (as onEventUpdated decides).
const emailEnabled = useEmailEnabled('posterPublished')
const email = computed(() =>
  eventEmailState(props.event, props.today, {
    notified: props.event.posterNotifiedAt,
    enabled: emailEnabled.value,
  }),
)
const publishNote = computed(() => {
  if (!publish.value) return 'Rozepsaný plakátek rodiče nevidí — zveřejníš ho, až bude hotový.'
  if (props.event.posterStatus === 'published') return 'Po uložení plakátek rodiče hned uvidí.'
  if (email.value === 'send')
    return 'Po uložení plakátek rodiče hned uvidí a rodičům dětí, které můžou jet, odejde e-mail s odkazem na něj.'
  return `Po uložení plakátek rodiče hned uvidí. ${noEmailNote(email.value, 'o plakátku')}`
})

// ---- image: resized here, uploaded on „uložit“ ----
const imageInput = ref(null)
const imageError = ref('')

function setImage(image) {
  if (form.value.image?.blob) URL.revokeObjectURL(form.value.image.url)
  form.value.image = image
}
onUnmounted(() => setImage(null))

async function pickImage(e) {
  const [file] = e.target.files
  e.target.value = ''
  if (!file) return
  imageError.value = ''
  const { blob, width, height, error } = await posterImageBlob(file)
  if (error) return (imageError.value = error)
  setImage({ blob, url: URL.createObjectURL(blob), width, height })
}

function removeImage() {
  setImage(null)
  imageError.value = ''
}

const submitted = ref(false)
const errors = computed(() => ({
  mapUrl:
    !form.value.mapUrl || /^https?:\/\/\S+$/.test(form.value.mapUrl.trim())
      ? ''
      : 'Odkaz musí začínat https://',
  price: /^\d{0,6}$/.test(price.value.trim()) ? '' : 'Napiš částku v Kč, jen číslo.',
}))
const shown = (field) => (submitted.value ? errors.value[field] : '')

const saving = ref(false)
const saveError = ref(false)
const savedNote = ref('')

async function save() {
  submitted.value = true
  if (Object.values(errors.value).some(Boolean)) return
  saving.value = true
  saveError.value = false
  const content = Object.fromEntries(
    Object.entries(form.value).map(([k, v]) => [k, typeof v === 'string' ? v.trim() : v]),
  )
  let uploaded = null
  try {
    const picked = content.image?.blob ? content.image : null
    if (picked) {
      uploaded = await uploadPosterImage(props.event.id, picked.blob)
      content.image = { ...uploaded, width: picked.width, height: picked.height }
    }
    await savePoster(props.event.id, {
      content,
      price: price.value.trim() === '' ? null : Number(price.value),
      publish: publish.value,
    })
    // The replaced or removed image isn't needed any more.
    if (savedImagePath && savedImagePath !== content.image?.path) {
      deletePosterImage(savedImagePath).catch((e) =>
        console.error('Deleting the old poster image failed', e),
      )
    }
    savedImagePath = content.image?.path ?? null
    if (picked) setImage(content.image)
    uploaded = null
    saved = snapshot()
    dirty.value = false
    submitted.value = false
    savedNote.value = publish.value ? 'uloženo — rodiče plakátek vidí' : 'uloženo jako rozepsané'
  } catch (e) {
    console.error('Saving the poster failed', e)
    saveError.value = true
    if (uploaded) deletePosterImage(uploaded.path).catch(() => {})
  } finally {
    saving.value = false
  }
}
watch(dirty, (d) => d && (savedNote.value = ''))

const grid = 'grid grid-cols-[repeat(auto-fit,minmax(min(100%,170px),1fr))] gap-x-4 gap-y-3.5'
const heading = 'm-0 mb-2 text-[16px] font-semibold text-ink'
</script>

<template>
  <section aria-labelledby="poster-title">
    <h3 id="poster-title" class="m-0 mb-4 text-[22px] font-medium tracking-[-0.02em] text-ink">
      Plakátek
    </h3>
    <p v-if="loading" class="m-0 font-hand text-xl text-muted">načítám…</p>
    <p v-else-if="loadError" role="alert" class="m-0 text-red">{{ LOAD_ERROR }}</p>
    <form v-else novalidate aria-label="Plakátek" @submit.prevent="save">
      <FormField v-slot="{ id }" label="Obecné informace o výpravě" rich-text class="mb-3.5">
        <textarea
          :id="id"
          v-model="form.intro"
          rows="3"
          maxlength="2000"
          placeholder="Pojeďte s námi na expedici na sever!"
          class="field-input resize-y"
        />
      </FormField>
      <div :class="grid" class="mb-[18px]">
        <FormField v-slot="{ id }" label="Kam se jede?">
          <input
            :id="id"
            v-model="form.destination"
            type="text"
            placeholder="Liberec"
            class="field-input"
          />
        </FormField>
        <FormField v-slot="{ id, describedBy }" label="Odkaz na mapu" :error="shown('mapUrl')">
          <input
            :id="id"
            v-model="form.mapUrl"
            type="url"
            placeholder="https://mapy.cz/…"
            class="field-input"
            :aria-invalid="!!shown('mapUrl')"
            :aria-describedby="describedBy"
          />
        </FormField>
      </div>

      <p :class="heading">Sraz</p>
      <div :class="grid">
        <FormField v-slot="{ id }" label="Čas u Památníku">
          <input :id="id" v-model="form.meetAtPamatnik" type="time" class="field-input" />
        </FormField>
        <FormField v-slot="{ id }" label="Čas na Hlaváku">
          <input :id="id" v-model="form.meetAtMainStation" type="time" class="field-input" />
        </FormField>
      </div>
      <FormField v-slot="{ id }" label="Sraz jinde" class="mt-3.5 mb-5">
        <input
          :id="id"
          v-model="form.meetElsewhere"
          type="text"
          placeholder="16:40 na nádraží Praha-Podbaba"
          class="field-input"
        />
      </FormField>

      <p :class="heading">Návrat</p>
      <div :class="grid">
        <FormField v-slot="{ id }" label="Návrat na Hlavák">
          <input :id="id" v-model="form.returnAtMainStation" type="time" class="field-input" />
        </FormField>
        <FormField v-slot="{ id }" label="Návrat k Památníku">
          <input :id="id" v-model="form.returnAtPamatnik" type="time" class="field-input" />
        </FormField>
      </div>
      <FormField v-slot="{ id }" label="Návrat jinde" class="mt-3.5 mb-5">
        <input
          :id="id"
          v-model="form.returnElsewhere"
          type="text"
          placeholder="16:40 na nádraží Praha-Podbaba"
          class="field-input"
        />
      </FormField>

      <div :class="grid" class="mb-[18px]">
        <FormField v-slot="{ id, describedBy }" label="Peněz (Kč)" :error="shown('price')">
          <input
            :id="id"
            v-model="price"
            type="text"
            inputmode="numeric"
            placeholder="800"
            class="field-input"
            :aria-invalid="!!shown('price')"
            :aria-describedby="describedBy"
          />
        </FormField>
        <FormField v-slot="{ id }" label="Jídlo">
          <input
            :id="id"
            v-model="form.food"
            type="text"
            placeholder="VLZ na pátek"
            class="field-input"
          />
        </FormField>
      </div>

      <PackingList
        v-model:items="form.packingItems"
        v-model:template-id="form.packingTemplateId"
        :templates="templates"
      />

      <FormField v-slot="{ id }" label="Poznámka" rich-text class="mt-5">
        <textarea
          :id="id"
          v-model="form.note"
          rows="3"
          maxlength="2000"
          placeholder="Cena je orientační, upřesníme ji podle počtu přihlášených."
          class="field-input resize-y"
        />
      </FormField>

      <div class="mt-3.5 flex flex-col gap-[7px]">
        <span class="text-[15px] font-medium text-ink">Obrázek</span>
        <div class="flex flex-wrap items-center gap-x-4 gap-y-2">
          <img
            v-if="form.image"
            :src="form.image.url"
            alt="Obrázek na plakátku"
            class="block h-[88px] w-auto max-w-[160px] rounded-[2px] bg-paper object-contain p-1 shadow-[0_6px_14px_rgba(34,48,31,.1)]"
            data-testid="poster-image"
          />
          <div class="flex flex-col items-start">
            <input
              ref="imageInput"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              class="sr-only"
              aria-label="Obrázek na plakátek"
              data-testid="poster-image-input"
              @change="pickImage"
            />
            <button type="button" class="btn-link text-[14.5px]" @click="imageInput.click()">
              {{ form.image ? 'změnit obrázek' : 'nahrát obrázek' }}
            </button>
            <button
              v-if="form.image"
              type="button"
              class="btn-link py-0.5 text-[14.5px] text-red! hover:text-ink!"
              @click="removeImage"
            >
              odebrat obrázek
            </button>
          </div>
        </div>
        <p v-if="imageError" role="alert" class="m-0 text-sm text-red">{{ imageError }}</p>
        <p class="m-0 text-[14px] text-[#8a7b5e]">
          Na plakátku bude malý náhled na konci, kliknutím se zvětší.
        </p>
      </div>

      <div
        class="mt-5 flex flex-wrap items-center gap-x-[18px] gap-y-3 border-t border-dashed border-line-soft pt-4"
      >
        <button
          type="submit"
          :disabled="saving"
          class="cursor-pointer rounded-full border-0 bg-green px-[26px] py-2.5 font-hand text-[24px] font-bold text-cream hover:bg-green-hover disabled:cursor-wait disabled:opacity-70"
        >
          uložit
        </button>
        <label class="flex min-h-11 cursor-pointer items-center gap-3 text-[15px] text-text">
          <input v-model="publish" type="checkbox" class="size-6 accent-green" />
          zveřejnit plakátek rodičům
        </label>
        <RouterLink
          :to="{ name: 'event-poster', params: { eventId: event.id } }"
          target="_blank"
          class="inline-block -rotate-[1.4deg] rounded-[2px] border-[1.5px] border-ink bg-gold-light px-4 py-1.5 font-hand text-[21px] font-bold text-ink no-underline hover:text-ink"
        >
          náhled plakátku
        </RouterLink>
        <span v-if="dirty" class="font-hand text-[21px] text-red" data-testid="poster-state">
          neuložené změny
        </span>
        <span
          v-else-if="savedNote"
          class="font-hand text-[21px] text-green"
          data-testid="poster-state"
        >
          {{ savedNote }}
        </span>
      </div>
      <p v-if="submitted && Object.values(errors).some(Boolean)" class="m-0 mt-2 text-sm text-red">
        Něco nesedí — zkontroluj označená pole.
      </p>
      <p v-if="saveError" role="alert" class="m-0 mt-2 text-sm text-red">{{ SAVE_ERROR }}</p>
      <p class="m-0 mt-2.5 text-[14px] text-[#8a7b5e]" data-testid="poster-note">
        {{ publishNote }}
        Náhled ukazuje uloženou verzi.
      </p>
    </form>
  </section>
</template>
