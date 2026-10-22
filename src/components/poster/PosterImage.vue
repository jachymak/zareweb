<script setup>
import { onMounted, onUnmounted, ref } from 'vue'
import PhotoSwipeLightbox from 'photoswipe/lightbox'
import 'photoswipe/style.css'

// The poster image as a small print; a click opens it full screen (PhotoSwipe,
// pinch-zoom on phones). `image` = { url, width, height }.
const props = defineProps({
  image: { type: Object, required: true },
})

const thumb = ref(null)
const lightbox = new PhotoSwipeLightbox({
  pswpModule: () => import('photoswipe'),
  showHideAnimationType: 'zoom',
  bgOpacity: 1,
  wheelToZoom: true,
  closeTitle: 'Zavřít (Esc)',
  zoomTitle: 'Přiblížit',
  errorMsg: 'Obrázek se nepodařilo načíst.',
})
lightbox.addFilter('thumbEl', () => thumb.value)
lightbox.addFilter('placeholderSrc', () => props.image.url)
onMounted(() => lightbox.init())
onUnmounted(() => lightbox.destroy())

function open() {
  const { url, width, height } = props.image
  lightbox.options.dataSource = [{ src: url, width, height, alt: 'Obrázek k akci' }]
  lightbox.loadAndOpen(0)
}
</script>

<template>
  <button
    type="button"
    class="block w-fit max-w-full -rotate-[1.2deg] cursor-zoom-in border-0 bg-paper p-1.5 shadow-[0_6px_14px_rgba(34,48,31,.12)] transition-transform hover:rotate-0"
    aria-label="Zvětšit obrázek"
    data-testid="poster-image"
    @click="open"
  >
    <img
      ref="thumb"
      :src="image.url"
      alt="Obrázek k akci"
      :width="image.width"
      :height="image.height"
      class="block h-auto max-h-[180px] w-auto max-w-[260px] object-contain"
    />
  </button>
</template>
