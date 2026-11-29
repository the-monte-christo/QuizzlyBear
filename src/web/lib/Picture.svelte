<script lang="ts">
  // Fragebild im Sticker-Rahmen, das seinen Platz ganz ausnutzt, ohne ihn zu sprengen:
  // so breit wie möglich, aber nie höher als der Kasten – egal ob Hoch- oder Querformat.
  // Kleine Bilder werden dabei vergrößert (auf einem 4K-Bildschirm wären 1280 Pixel sonst winzig).
  import type { ImageRef } from '../../shared/quiz';

  let { image }: { image: ImageRef } = $props();
</script>

<div class="fit">
  <img src={image.src} alt="" width={image.w} height={image.h} style="--ratio:{image.w / image.h}" />
</div>

<style>
  .fit {
    container-type: size;
    width: 100%;
    height: 100%;
    min-width: 0;
    min-height: 0;
    display: grid;
    place-items: center;
  }
  img {
    display: block;
    box-sizing: border-box;
    width: min(100cqw, 100cqh * var(--ratio));
    height: auto;
    aspect-ratio: var(--ratio);
    object-fit: cover;
    border: var(--pic-line, 0.26rem) solid var(--ink);
    border-radius: var(--pic-radius, 1.6rem);
    box-shadow: var(--pic-shadow, var(--drop-l));
    background: #fff;
  }
</style>
