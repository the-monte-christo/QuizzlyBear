<script lang="ts">
  // Lesezeit: Der Balken füllt sich, bis die Antworten erscheinen. Wie beim Zeitbalken läuft er
  // als reine CSS-Animation (transform); hier zählt bewusst keine Sekundenzahl herunter –
  // die Runde soll lesen, nicht auf eine Uhr schauen.
  import Icon from './Icon.svelte';

  let {
    until,
  }: {
    /** Zeitpunkt (performance.now()), an dem die Antworten erscheinen. */
    until: number;
  } = $props();

  // Dauer nur beim (Neu-)Start festlegen
  const dur = $derived(Math.max(0, until - performance.now()));
</script>

<div class="read" role="status" aria-label="Lesezeit – die Antworten erscheinen gleich">
  <div class="tag"><Icon name="eye" /><span>Lesezeit</span></div>
  <div class="track">
    {#key until}
      <div class="fill" style="animation-duration:{dur}ms"></div>
    {/key}
  </div>
</div>

<style>
  .read {
    display: flex;
    align-items: center;
    gap: 0.7em;
    width: 100%;
  }
  .tag {
    display: flex;
    align-items: center;
    gap: 0.35em;
    padding: 0.15em 0.7em;
    border: var(--line) solid var(--ink);
    border-radius: 99rem;
    background: var(--honey);
    font-weight: 700;
    white-space: nowrap;
  }
  .track {
    flex: 1;
    height: 0.9em;
    border: var(--line) solid var(--ink);
    border-radius: 99rem;
    background: var(--paper);
    overflow: hidden;
  }
  .fill {
    height: 100%;
    background: var(--honey);
    transform-origin: left center;
    animation: fill-up linear both;
    will-change: transform;
  }
  @keyframes fill-up {
    from {
      transform: scaleX(0);
    }
    to {
      transform: scaleX(1);
    }
  }
</style>
