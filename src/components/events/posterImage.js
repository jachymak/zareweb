import { fitWithin, photoFileProblem } from '@shared/photos'
import { MAX_POSTER_IMAGE_BYTES, POSTER_IMAGE_EDGE } from '@shared/events'

// Image picked for a poster → a JPEG with the long edge at most
// POSTER_IMAGE_EDGE, { blob, width, height }, or { error } with the reason.
const PROBLEMS = {
  heic: 'Obrázky ve formátu HEIC (iPhone) nejsou podporované. Exportuj ho prosím jako JPEG.',
  type: 'Tohle není obrázek — nahraj JPEG, PNG nebo WebP.',
  size: 'Obrázek je moc velký (víc než 30 MB).',
  empty: 'Soubor je prázdný.',
  decode: 'Obrázek se nepodařilo otevřít. Zkus ho uložit jako JPEG.',
}

export async function posterImageBlob(file) {
  const problem = photoFileProblem(file)
  if (problem) return { error: PROBLEMS[problem] }
  let bitmap
  try {
    bitmap = await createImageBitmap(file) // turned upright by its EXIF orientation
  } catch {
    return { error: PROBLEMS.decode }
  }
  const { width, height } = fitWithin(bitmap.width, bitmap.height, POSTER_IMAGE_EDGE)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  context.fillStyle = '#fff' // transparent PNGs on white, not black
  context.fillRect(0, 0, width, height)
  context.imageSmoothingQuality = 'high'
  context.drawImage(bitmap, 0, 0, width, height)
  bitmap.close()
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85))
  canvas.width = canvas.height = 0
  if (!blob || blob.size > MAX_POSTER_IMAGE_BYTES) return { error: PROBLEMS.decode }
  return { blob, width, height }
}
