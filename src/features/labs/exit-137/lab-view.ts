import { renderBriefing } from './briefing';
import type { Challenge } from './challenges';
import { renderCode } from './code-view';
import {
  isComplete,
  listMegabytes,
  MACHINE,
  type BatchSize,
  type Build,
  type Card,
  type Incident,
  type RunState,
} from './engine';
import { renderHud } from './hud-view';
import type { LabText } from './lab-text';
import type { Progress } from './progress';
import { renderLiveObjectives, renderResult } from './result-view';

export class Exit137View {
  constructor(
    private readonly root: HTMLElement,
    private readonly text: LabText,
  ) {}

  private one<Type extends Element = HTMLElement>(selector: string): Type {
    return this.root.querySelector<Type>(selector)!;
  }

  showBriefing(challenge: Challenge) {
    const sheet = this.one('[data-briefing]');
    renderBriefing(this.text, sheet, challenge);
    sheet.hidden = false;
    this.one<HTMLButtonElement>('[data-briefing-start]').focus({ preventScroll: true });
  }

  hideBriefing() {
    this.one('[data-briefing]').hidden = true;
  }

  renderHud(challenge: Challenge, progress: Progress) {
    renderHud(this.text, this.root, challenge, progress);
  }

  renderScript(build: Build, batchSize: BatchSize, canEdit: boolean) {
    renderCode(this.text.copy, this.one('[data-code]'), build, batchSize, canEdit);
  }

  renderIncident(kind: Incident['kind'] | undefined, active: boolean) {
    const banner = this.one('[data-incident]');
    banner.hidden = kind === undefined;
    if (kind === undefined) return;
    banner.className = active ? 'oom-incident is-active' : 'oom-incident is-warning';
    const copy = this.text.copy.incidents[kind];
    this.one('[data-incident-title]').textContent = active ? copy.title : this.text.copy.controls.attention;
    this.one('[data-incident-text]').textContent = active ? copy.text : copy.warning;
  }

  setStreaming(streaming: boolean) {
    this.one('[data-stage]').classList.toggle('is-streaming', streaming);
  }

  scrollToStage() {
    this.one('[data-stage]').scrollIntoView({ block: 'center', behavior: 'instant' });
  }

  resetStage() {
    this.one('[data-stage]').classList.remove('is-killed', 'is-done', 'is-streaming', 'is-loading', 'is-paused');
    this.renderIncident(undefined, false);
  }

  finishStage(survived: boolean) {
    this.renderIncident(undefined, false);
    const stage = this.one('[data-stage]');
    stage.classList.remove('is-streaming', 'is-loading');
    stage.classList.add(survived ? 'is-done' : 'is-killed');
  }

  finishControls(challenge: Challenge, run: RunState) {
    renderLiveObjectives(this.text, this.root, challenge, run);
    this.one('[data-progress]').hidden = true;
    this.one('[data-pause]').hidden = true;
    this.one('[data-stop]').hidden = true;
  }

  showResult(resultState: Parameters<typeof renderResult>[2], scroll: boolean) {
    renderResult(this.text, this.root, resultState);
    const result = this.one('[data-result]');
    result.hidden = false;
    if (scroll) result.scrollIntoView({ block: 'start', behavior: 'instant' });
  }

  renderCards(challenge: Challenge, build: Build, progress: Progress, running: boolean) {
    this.root.querySelectorAll<HTMLElement>('[data-card]').forEach((element) => {
      const card = element.dataset.card as Card;
      element.hidden = !challenge.cards.includes(card);
      element.classList.toggle('is-placed', build.read === card || build.write === card);
      element.classList.toggle(
        'is-new',
        challenge.id > 1 && challenge.newCards.includes(card) && !progress.survived[challenge.id],
      );
      element.classList.toggle('is-locked', running);
      if (!challenge.cards.includes(card)) element.classList.remove('is-flipped');
      element.draggable = !running;
      element.querySelector<HTMLButtonElement>('[data-place]')!.disabled = running;
    });
    this.root.querySelectorAll<HTMLElement>('[data-group]').forEach((group) => {
      const visibleCards = group.querySelectorAll('[data-card]:not([hidden])').length;
      group.hidden = visibleCards === 0;
      group.style.flexGrow = String(visibleCards);
    });
    const run = this.one<HTMLButtonElement>('[data-run]');
    run.disabled = !isComplete(build);
    run.textContent = isComplete(build) ? this.text.copy.controls.run : this.text.copy.controls.completeTheCode;
  }

  setPaused(paused: boolean) {
    this.one('[data-pause]').textContent = paused ? this.text.copy.controls.resume : this.text.copy.controls.pause;
    this.one('[data-stage]').classList.toggle('is-paused', paused);
  }

  setRunControls(running: boolean) {
    this.one('[data-run]').hidden = running;
    this.one('[data-pause]').hidden = !running;
    this.one('[data-stop]').hidden = !running;
    this.one('[data-progress]').hidden = !running;
    this.one('[data-pause]').textContent = this.text.copy.controls.pause;
    this.one('[data-result]').hidden = true;
  }

  renderStage(challenge: Challenge, build: Build, run: RunState | null) {
    const { scenario } = challenge;
    const limit = scenario.memoryLimitMegabytes;
    const megabytes = run?.megabytes ?? (isComplete(build) ? MACHINE.baseMegabytes : 0);
    const share = Math.min(1, megabytes / limit);
    const squeeze = run?.incident?.kind === 'memory-squeeze' ? run.incident.amount / limit : 0;
    this.one('[data-memory-fill]').style.width = `${share * 100}%`;
    this.one('[data-memory-squeeze]').style.width = `${squeeze * 100}%`;
    this.one('[data-memory-label]').textContent =
      `${this.text.format.megabytes(megabytes)} / ${this.text.format.megabytes(limit - squeeze * limit)}`;
    const effectiveShare = Math.min(1, megabytes / (limit * (1 - squeeze)));
    const memory = this.one('[data-memory]');
    memory.classList.toggle('is-warm', effectiveShare > 0.6);
    memory.classList.toggle('is-danger', effectiveShare > 0.85);
    const hero = this.one('[data-hero]');
    hero.style.setProperty('--fill', String(effectiveShare));
    hero.classList.toggle('is-warm', effectiveShare > 0.6);
    hero.classList.toggle('is-danger', effectiveShare > 0.85);
    this.one('[data-stage]').classList.toggle('is-loading', run?.phase === 'loading');
    this.one('[data-rows]').style.height = `${this.logsLeft(run) * 100}%`;
    renderLiveObjectives(this.text, this.root, challenge, run);
    this.one('[data-progress] i').style.width = `${run === null ? 0 : (run.step / scenario.steps) * 100}%`;
  }

  /** Share of the logs still on the shelf. A list too big to fit barely makes a dent before dying. */
  private logsLeft(run: RunState | null) {
    if (run === null) return 1;
    if (run.build.read === 'load-all') return 1 - Math.min(1, run.loadedMegabytes / listMegabytes(run.scenario));
    return 1 - run.logsAnalyzed / run.scenario.logs;
  }

  /** The game takes the screen under the site navigation, and the page opens on it. */
  fitToScreen = () => {
    const navigation = document.querySelector<HTMLElement>('.site-header')?.offsetHeight ?? 0;
    this.root.style.setProperty('--oom-nav', `${navigation}px`);
    const game = this.one('[data-game]');
    const top = game.getBoundingClientRect().top + window.scrollY - navigation - 8;
    if (window.scrollY < top + 40 && window.matchMedia('(min-width: 901px)').matches) window.scrollTo({ top });
  };

  flipCard(element: HTMLElement) {
    element.classList.toggle('is-flipped');
  }

  showDrag(direction: 'drags-read' | 'drags-write') {
    this.one('[data-code-panel]').classList.add('is-dragging', direction);
  }

  clearDrag() {
    this.one('[data-code-panel]').classList.remove('is-dragging', 'drags-read', 'drags-write');
  }
}
