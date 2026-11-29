<script lang="ts">
  import Icon from '../lib/Icon.svelte';
  import ReadBar from '../lib/ReadBar.svelte';
  import TimerBar from '../lib/TimerBar.svelte';
  import { PLAYER_UI } from '../../types/player';
  import { TYPE_LABELS } from '../../types/labels';
  import { game } from './game.svelte';

  const s = $derived(game.state!);
  const q = $derived(s.question!);
  const Ui = $derived(PLAYER_UI[q.type]);
  // Bild-Typen (pin, circle) zeigen ihr Bild selbst – außer in der Lesezeit
  const ownImage = $derived(q.type === 'pin' || q.type === 'circle');
  // Lesezeit: Frage (und Bild) stehen da, die Antworten kommen erst danach
  const reading = $derived(game.reading && s.phase !== 'locked');
  const showImage = $derived(!!q.image && (reading || !ownImage));
  // Bild groß ansehen: gilt nur für die Frage, bei der getippt wurde
  let zoomFor = $state(-1);
  const zoom = $derived(zoomFor === q.index && !!q.image);
  const lockText = $derived(
    s.lockReason === 'all' ? 'Alle haben geantwortet!' : s.lockReason === 'host' ? 'Frage beendet' : 'Zeit um!',
  );
</script>

<div class="stage">
  <div class="top">
    <span class="pill count">{q.index + 1}/{q.total}</span>
    {#if reading}
      <ReadBar until={game.openAt} />
    {:else}
      <TimerBar deadline={game.deadline} total={q.time * 1000} frozen={s.phase === 'locked'} />
    {/if}
  </div>

  {#if s.phone.showQuestion}
    <div class="card qtext" class:with-img={showImage} class:reading>
      {#if showImage && q.image}
        <button class="shot" type="button" aria-label="Bild groß ansehen" onclick={() => (zoomFor = q.index)}>
          <img src={q.image.src} alt="" width={q.image.w} height={q.image.h} />
          <span class="zoom"><Icon name="zoom" /></span>
        </button>
      {/if}
      <p>{q.text}</p>
    </div>
  {:else}
    <p class="look pill"><Icon name="expand" /> Frage auf dem großen Bildschirm</p>
  {/if}

  {#if reading}
    <div class="center wait">
      <p class="plate">{s.phone.showQuestion ? 'Lies in Ruhe – die Antworten kommen gleich.' : 'Lies die Frage auf dem großen Bildschirm – die Antworten kommen gleich.'}</p>
    </div>
  {:else if Ui}
    {#key q.index}
      <Ui {q} value={game.answer?.value} locked={game.locked} showText={s.phone.showAnswerText} submit={(v) => game.submit(v)} />
    {/key}
  {:else}
    <div class="center"><p>Dieser Fragetyp wird von deiner App-Version nicht unterstützt.</p></div>
  {/if}

  <div class="status" aria-live="polite">
    {#if reading}
      <!-- während der Lesezeit gibt es nichts zu melden -->
    {:else if game.locked}
      <span class="pill lock pop-in"><Icon name="lock" /> {lockText}</span>
    {:else if game.answer && !game.answer.sent}
      <span class="plate">Sende …</span>
    {:else if game.answer && (q.type === 'mcsa' || q.type === 'poll')}
      <span class="pill sent pop-in"><Icon name="check" /> Antwort ist drin – ändern ist erlaubt</span>
    {:else if !game.answer}
      <span class="plate">{TYPE_LABELS[q.type].hint}</span>
    {/if}
  </div>
</div>

{#if zoom && q.image}
  <!-- Bild in voller Größe; ein Tipp irgendwohin schließt es wieder. Die Zeit läuft weiter. -->
  <button class="lightbox" type="button" aria-label="Bild schließen" onclick={() => (zoomFor = -1)}>
    <img src={q.image.src} alt="" width={q.image.w} height={q.image.h} />
    <span class="plate">Tippen zum Schließen</span>
  </button>
{/if}

<style>
  .top {
    flex: none;
    display: flex;
    align-items: center;
    gap: 0.6rem;
    font-size: 1.05rem;
  }
  .count {
    font-variant-numeric: tabular-nums;
  }
  .qtext {
    flex: none;
    padding: 0.7rem 0.9rem;
    font-size: 1.15rem;
    font-weight: 600;
    line-height: 1.2;
    max-height: 34%;
    overflow-y: auto;
    transform: rotate(-0.4deg);
  }
  .qtext.with-img {
    display: flex;
    gap: 0.7rem;
    align-items: center;
  }
  .shot {
    position: relative;
    flex: none;
    width: 34%;
    padding: 0;
    border: 0;
    background: none;
    line-height: 0;
    cursor: zoom-in;
  }
  .shot img {
    width: 100%;
    max-height: 7rem;
    height: auto;
    object-fit: contain;
    border-radius: var(--r-s);
    border: 0.12rem solid var(--ink);
    background: #fff;
  }
  .zoom {
    position: absolute;
    right: -0.3rem;
    bottom: -0.3rem;
    display: grid;
    place-items: center;
    width: 1.6rem;
    height: 1.6rem;
    border: 0.12rem solid var(--ink);
    border-radius: 50%;
    background: var(--honey);
    font-size: 0.95rem;
    line-height: 1;
  }
  /* Lesezeit: Das Bild bekommt den Platz, den später die Antworten brauchen */
  .qtext.reading {
    flex: 0 1 auto;
    min-height: 0;
    max-height: none;
    flex-direction: column;
    font-size: 1.3rem;
    text-align: center;
  }
  .qtext.reading .shot {
    width: auto;
    max-width: 100%;
    min-height: 0;
  }
  .qtext.reading .shot img {
    width: auto;
    max-width: 100%;
    max-height: 42svh;
  }
  .wait {
    font-size: 1.05rem;
    font-weight: 600;
  }
  .lightbox {
    position: fixed;
    inset: 0;
    z-index: 50;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.8rem;
    padding: 0.8rem;
    border: 0;
    background: rgba(41, 24, 8, 0.86);
    font: inherit;
    color: inherit;
    cursor: zoom-out;
  }
  .lightbox img {
    max-width: 100%;
    max-height: 82svh;
    width: auto;
    height: auto;
    object-fit: contain;
    border: 0.16rem solid var(--ink);
    border-radius: var(--r-s);
    background: #fff;
  }
  .look {
    align-self: center;
    flex: none;
    font-size: 0.95rem;
  }
  .status {
    flex: none;
    min-height: 2.1rem;
    display: flex;
    align-items: center;
    justify-content: center;
    text-align: center;
    font-size: 0.98rem;
    font-weight: 600;
  }
  .sent {
    background: var(--ok-bg);
    color: var(--ok);
    border-color: var(--ok);
    white-space: normal;
  }
  .lock {
    background: var(--ink);
    color: #fff;
  }
</style>
