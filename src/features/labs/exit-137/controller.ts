import { localeFrom } from '@/i18n/locale';
import { recordAttempt, type Attempt } from './attempts';
import { CHALLENGES, INCIDENT_WARNING, requestedChallengeId, starsFor, type Challenge } from './challenges';
import { CoachOverlay, type Coach } from './coach-overlay';
import { tutorial } from './tutorial';
import {
  advance,
  BATCH_SIZES,
  isComplete,
  isOver,
  isReadCard,
  outcomeOf,
  startRun,
  type BatchSize,
  type Build,
  type Card,
  type Incident,
  type RunState,
} from './engine';
import { labTextFor, type LabText } from './lab-text';
import { loadProgress, loadSeenTips, recordRun, saveSeenTips, type Progress } from './progress';
import { Exit137View } from './lab-view';
import { StageAnimator } from './stage-animator';

const STEPS_PER_SECOND = 30;

class Exit137Lab extends HTMLElement {
  private text: LabText = labTextFor('es');
  private view!: Exit137View;
  private challenge: Challenge = CHALLENGES[0]!;
  private build: Build = { read: null, write: null };
  private batchSize: BatchSize = 1_000;
  private progress: Progress = { stars: {}, survived: {} };
  private seen = new Set<string>();
  private run: RunState | null = null;
  private paused = false;
  private frame = 0;
  private lastTime = 0;
  private stepClock = 0;
  private draggedCard: Card | null = null;
  private tutorialIndex: number | null = null;
  private warnedIncidents = new Set<Incident>();
  private attempts = new Map<number, readonly Attempt[]>();
  private readonly coach = new CoachOverlay(this, () => this.isNarrow);
  private readonly animator = new StageAnimator(this, () => this.reducedMotion);

  connectedCallback() {
    this.text = labTextFor(localeFrom(this.dataset.locale));
    this.view = new Exit137View(this, this.text);
    this.progress = loadProgress();
    this.seen = loadSeenTips();
    this.listen();
    this.view.fitToScreen();
    window.addEventListener('resize', this.view.fitToScreen);

    // Every visit starts over at the challenge in the link, or challenge 1; the stars won stay.
    this.selectChallenge(requestedChallengeId(window.location.search));
    void document.fonts.ready.then(this.coach.place);
    this.frame = requestAnimationFrame(this.tick);
  }

  disconnectedCallback() {
    cancelAnimationFrame(this.frame);
    window.removeEventListener('resize', this.coach.place);
    window.removeEventListener('resize', this.view.fitToScreen);
  }

  private listen() {
    this.querySelectorAll<HTMLButtonElement>('[data-challenge]').forEach((button) =>
      button.addEventListener('click', () => this.selectChallenge(Number(button.dataset.challenge))),
    );
    this.querySelectorAll<HTMLElement>('[data-card]').forEach((element) => {
      const card = element.dataset.card as Card;
      element.querySelector('[data-place]')!.addEventListener('click', () => this.place(card));
      element.querySelector('[data-flip]')!.addEventListener('click', () => this.view.flipCard(element));
      element.addEventListener('dragstart', (event) => {
        this.draggedCard = card;
        event.dataTransfer?.setData('text/plain', card);
        this.view.showDrag(isReadCard(card) ? 'drags-read' : 'drags-write');
      });
      element.addEventListener('dragend', () => {
        this.draggedCard = null;
        this.view.clearDrag();
      });
    });
    const codePanel = this.one('[data-code-panel]');
    codePanel.addEventListener('dragover', (event) => {
      if (this.draggedCard !== null && this.canEdit) event.preventDefault();
    });
    codePanel.addEventListener('drop', (event) => {
      event.preventDefault();
      if (this.draggedCard !== null) this.place(this.draggedCard);
    });
    codePanel.addEventListener('click', (event) => {
      const target = event.target as HTMLElement;
      const remove = target.closest<HTMLElement>('[data-remove]');
      if (remove) this.removeCard(remove.dataset.remove as Card);
      const dial = target.closest<HTMLElement>('[data-dial]');
      if (dial) this.turnDial(dial.dataset.dial === '+' ? 1 : -1);
    });

    this.one('[data-run]').addEventListener('click', () => this.start());
    this.one('[data-pause]').addEventListener('click', () => this.setPaused(!this.paused));
    this.one('[data-stop]').addEventListener('click', () => this.stop());
    this.one('[data-retry]').addEventListener('click', () => this.stop());
    this.one('[data-next]').addEventListener('click', () => this.selectChallenge(this.challenge.id + 1));
    this.one('[data-help]').addEventListener('click', () => this.startTutorial());
    this.one('[data-briefing-start]').addEventListener('click', () => this.closeBriefing());
    this.one('[data-bubble-next]').addEventListener('click', () => this.coach.current?.onNext?.());
    this.one('[data-bubble-skip]').addEventListener('click', () => this.endTutorial());
    window.addEventListener('resize', this.coach.place);
    // Scroll events do not bubble: capturing is what catches the code panel and the hand of cards.
    this.addEventListener('scroll', this.coach.follow, true);
  }

  private one<Type extends Element = HTMLElement>(selector: string): Type {
    return this.querySelector<Type>(selector)!;
  }

  private get canEdit() {
    return this.run === null;
  }

  /** On a phone the game stacks and is taller than the screen, so the page has to follow the action. */
  private get isNarrow() {
    return window.matchMedia('(max-width: 900px)').matches;
  }

  private get reducedMotion() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  // ── Challenge and pipeline ──────────────────────────────────────────

  private selectChallenge(id: number) {
    const challenge = CHALLENGES.find((candidate) => candidate.id === id);
    if (challenge === undefined) return;
    this.challenge = challenge;
    this.build = { read: null, write: null };
    this.stop();
    this.view.renderHud(this.challenge, this.progress);
    this.view.renderCards(this.challenge, this.build, this.progress, !this.canEdit);
    this.view.renderScript(this.build, this.batchSize, this.canEdit);
    // Entering a challenge always starts it from scratch, on its sheet.
    if (this.tutorialIndex === null) this.view.showBriefing(this.challenge);
  }

  private closeBriefing() {
    this.view.hideBriefing();
    if (!this.seen.has('tutorial') && this.challenge.id === 1) this.startTutorial();
    else this.offerNewCardTip();
  }

  private place(card: Card) {
    if (!this.canEdit || !this.challenge.cards.includes(card)) return;
    this.build = isReadCard(card) ? { ...this.build, read: card } : { ...this.build, write: card };
    this.afterBuildChange();
    if (card === 'batches' && this.tutorialIndex === null) {
      this.showTip('dial', {
        target: '[data-dial-control]',
        ...this.text.copy.tips.dial,
        button: this.text.copy.controls.gotIt,
        skippable: false,
      });
    }
  }

  private removeCard(card: Card) {
    if (!this.canEdit) return;
    this.build = isReadCard(card) ? { ...this.build, read: null } : { ...this.build, write: null };
    this.afterBuildChange();
  }

  private afterBuildChange() {
    this.view.renderCards(this.challenge, this.build, this.progress, !this.canEdit);
    this.view.renderScript(this.build, this.batchSize, this.canEdit);
    this.view.renderStage(this.challenge, this.build, null);
    this.advanceTutorial();
  }

  private turnDial(direction: 1 | -1) {
    if (!this.canEdit) return;
    const index = BATCH_SIZES.indexOf(this.batchSize) + direction;
    const next = BATCH_SIZES[Math.max(0, Math.min(BATCH_SIZES.length - 1, index))];
    if (next === undefined || next === this.batchSize) return;
    this.batchSize = next;
    this.view.renderScript(this.build, this.batchSize, this.canEdit);
  }

  // ── Running ─────────────────────────────────────────────────────────

  private start() {
    if (!isComplete(this.build) || this.run !== null) return;
    const build = this.build;
    this.run = startRun(build, this.challenge.scenario);
    this.paused = false;
    this.stepClock = 0;
    this.warnedIncidents.clear();
    this.resetStage();
    if (build.read === 'load-all') this.animator.walkToShelf();
    this.view.setStreaming(build.read === 'cursor');
    this.view.setRunControls(true);
    this.view.renderCards(this.challenge, this.build, this.progress, !this.canEdit);
    this.view.renderScript(this.build, this.batchSize, this.canEdit);
    if (this.tutorialIndex !== null && tutorial[this.tutorialIndex]?.until === 'run') this.endTutorial();
    if (this.isNarrow) this.view.scrollToStage();
    if (this.reducedMotion) {
      let run = this.run;
      while (!isOver(run)) run = advance(run, this.batchSize);
      this.run = run;
      this.finish();
    }
  }

  private stop() {
    this.run = null;
    this.paused = false;
    this.view.setRunControls(false);
    this.resetStage();
    this.view.renderCards(this.challenge, this.build, this.progress, !this.canEdit);
    this.view.renderScript(this.build, this.batchSize, this.canEdit);
  }

  private setPaused(paused: boolean) {
    this.paused = paused;
    this.view.setPaused(paused);
  }

  private tick = (now: number) => {
    const elapsed = this.lastTime === 0 ? 0 : Math.min(0.1, (now - this.lastTime) / 1000);
    this.lastTime = now;
    let run = this.run;
    if (run !== null && !isOver(run) && !this.paused && this.coach.current === null) {
      this.stepClock += elapsed;
      while (this.stepClock >= 1 / STEPS_PER_SECOND && !isOver(run)) {
        this.stepClock -= 1 / STEPS_PER_SECOND;
        run = advance(run, this.batchSize);
        this.animator.react(run);
      }
      this.run = run;
      this.view.renderStage(this.challenge, this.build, run);
      this.warnAboutIncidents(run);
      if (isOver(run)) this.finish();
    }
    if (!this.paused && this.coach.current === null) this.animator.animate(elapsed, this.run);
    this.frame = requestAnimationFrame(this.tick);
  };

  private warnAboutIncidents(run: RunState) {
    const progress = run.logsAnalyzed / run.scenario.logs;
    const upcoming = run.scenario.incidents.find(
      (incident) => progress >= incident.from - INCIDENT_WARNING && progress < incident.from,
    );
    if (run.incident !== null && !isOver(run)) {
      this.view.renderIncident(run.incident.kind, true);
    } else if (upcoming !== undefined && !isOver(run)) {
      this.view.renderIncident(upcoming.kind, false);
      if (!this.warnedIncidents.has(upcoming)) {
        this.warnedIncidents.add(upcoming);
        this.animator.surprise();
        this.showTip(`incident-${upcoming.kind}`, {
          target: '[data-incident]',
          side: 'left',
          ...this.text.copy.tips.incident(this.text.copy.incidents[upcoming.kind].tip),
          button: this.text.copy.controls.continue,
          skippable: false,
        });
      }
    } else {
      this.view.renderIncident(undefined, false);
    }
  }

  private finish() {
    const run = this.run;
    if (run === null) return;
    const build = run.build;
    const outcome = outcomeOf(run);
    const stars = starsFor(this.challenge, outcome);
    const survived = outcome.killedBy === null;
    this.view.renderStage(this.challenge, this.build, run);
    this.view.finishStage(survived);
    this.animator.stopWalking();
    if (survived) this.animator.confetti();
    else this.animator.burst();

    this.progress = recordRun(this.progress, this.challenge.id, stars, survived);
    const attempts = recordAttempt(this.attempts.get(this.challenge.id) ?? [], {
      build,
      batchSize: this.batchSize,
      stars,
      outcome,
    });
    this.attempts.set(this.challenge.id, attempts);
    this.view.renderHud(this.challenge, this.progress);
    this.view.finishControls(this.challenge, run);

    window.setTimeout(
      () => {
        if (this.run !== run) return;
        const hasNext = CHALLENGES.some(({ id }) => id === this.challenge.id + 1);
        this.view.showResult({ challenge: this.challenge, build, outcome, stars, attempts, hasNext }, this.isNarrow);
      },
      this.reducedMotion ? 0 : 1_300,
    );
  }

  // ── Stage ───────────────────────────────────────────────────────────

  private resetStage() {
    this.view.resetStage();
    this.animator.reset();
    this.view.renderStage(this.challenge, this.build, null);
    this.animator.animate(0, null);
  }

  // ── Tutorial and tips ───────────────────────────────────────────────

  private startTutorial() {
    this.coach.hide();
    // The tutorial plays on challenge 1, so its sheet is not needed on top.
    this.view.hideBriefing();
    // Always from an empty method: the tutorial points at the holes. Set first, so no sheet opens.
    this.tutorialIndex = 0;
    this.selectChallenge(1);
    this.showTutorialStep();
  }

  private showTutorialStep() {
    const index = this.tutorialIndex;
    const step = index === null ? undefined : tutorial[index];
    if (index === null || step === undefined) return this.endTutorial();
    this.coach.show({
      target: step.target,
      side: step.side,
      ...(step.alsoHighlight === undefined ? {} : { alsoHighlight: step.alsoHighlight }),
      ...this.text.copy.tutorial[step.id]!,
      step: this.text.copy.controls.step(index + 1, tutorial.length),
      ...(step.until === undefined ? {} : { waiting: this.text.copy.waiting[step.until] }),
      button: step.until === undefined ? this.text.copy.page.next : null,
      skippable: true,
      onNext: () => {
        this.tutorialIndex = index + 1;
        this.showTutorialStep();
      },
    });
  }

  private advanceTutorial() {
    if (this.tutorialIndex === null || tutorial[this.tutorialIndex]?.until === undefined) return;
    // Follows the method in both directions: removing a card goes back to the step that asks for it.
    this.tutorialIndex = tutorial.findIndex(
      ({ until }) =>
        (until === 'read' && this.build.read === null) ||
        (until === 'write' && this.build.write === null) ||
        until === 'run',
    );
    this.showTutorialStep();
  }

  private endTutorial() {
    this.tutorialIndex = null;
    this.seen.add('tutorial');
    saveSeenTips(this.seen);
    this.coach.hide();
  }

  private offerNewCardTip() {
    if (this.tutorialIndex !== null || this.challenge.id === 1) return;
    const card = this.challenge.newCards[0];
    if (card === undefined) return;
    this.showTip(`card-${card}`, {
      target: `[data-card="${card}"]`,
      ...this.text.copy.tips.newCard(this.text.copy.cards[card].label),
      button: this.text.copy.controls.okay,
      skippable: false,
    });
  }

  private showTip(id: string, coach: Omit<Coach, 'onNext'>) {
    if (this.seen.has(id) || this.coach.current !== null) return;
    this.seen.add(id);
    saveSeenTips(this.seen);
    this.coach.show({ ...coach, onNext: () => this.coach.hide() });
  }
}

customElements.define('exit-137-lab', Exit137Lab);
