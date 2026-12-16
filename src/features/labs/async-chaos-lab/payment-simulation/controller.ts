import { PLAYBACK_SPEEDS, TICK_MILLISECONDS, advance, continueAfterIncident, initialState } from './engine';
import type { SimulationConfig, SimulationState } from './engine';
import { cleanLabel } from '../shared/text';
import type { Labels } from './labels';
import { paymentCopy } from './copy';
import { closeOutcome, paintOutcome, paintTutorial } from './dialogs';
import { paintGuide, revealGuide } from './guide-panel';
import type { PaymentLabDefinition } from './definition';
import type { GuideStage } from './guide';
import type { AchievementId } from './achievements';
import { WORKER_RETURN_MILLISECONDS, WorkerActor } from './worker-actor';
import {
  paintAchievements,
  paintOutcomePending,
  paintPaymentLab,
  paintShell,
  paintStepCards,
  paintStorageName,
} from './painter';
import { labLocale } from '../shared/lab-ui';
import type { PaymentLabSettings, PaymentLabView, RetryStage } from './lab-view';
import { restoreAchievements, restoreLabels, saveAchievements, saveLabel } from './session';

export abstract class PaymentLab extends HTMLElement implements PaymentLabView, PaymentLabSettings {
  abstract readonly definition: PaymentLabDefinition;
  config!: SimulationConfig;
  state!: SimulationState;
  labels!: Labels;
  defaults!: Labels;
  private timer: ReturnType<typeof setInterval> | undefined;
  private retryTimer: ReturnType<typeof setTimeout> | undefined;
  retryStage: RetryStage | undefined;
  private actor: WorkerActor | undefined;
  private outcomeTimer: ReturnType<typeof setTimeout> | undefined;
  playing = false;
  speed = 1;
  guide: GuideStage = 'off';
  private backup:
    | {
        config: SimulationConfig;
        state: SimulationState;
        inspected: number;
        personalizing: boolean;
      }
    | undefined;
  inspected = -1;
  private guideTarget = '';
  personalizing = false;
  runId = 0;
  private lastOutcome = '';
  private unlocked = new Set<AchievementId>();
  notices: AchievementId[] = [];
  get locale() {
    return labLocale(this);
  }
  get copy() {
    return paymentCopy(this.locale);
  }
  element<T extends HTMLElement = HTMLElement>(selector: string) {
    return this.querySelector<T>(selector)!;
  }
  name(key: 'api' | 'storage' | 'worker') {
    return cleanLabel(this.labels[key], this.defaults[key]);
  }
  job(index: number) {
    return cleanLabel(this.labels.jobs[index], this.defaults.jobs[index]!);
  }
  step(index: number) {
    return cleanLabel(this.labels.steps[index], this.defaults.steps[index] ?? `${this.copy.step} ${index + 1}`);
  }
  // Lifecycle: initialize once connected; stop timers/listeners on disconnect.
  connectedCallback() {
    this.config = this.definition.defaultConfig();
    this.state = initialState(this.config);
    this.defaults = structuredClone(this.definition.defaultLabels(this.locale));
    this.labels = restoreLabels(this.defaults, this.definition.stepNamesKey, this.locale);
    this.unlocked = restoreAchievements();
    this.syncStorageName();
    paintShell(this);
    this.addEventListener('click', this.onClick);
    this.addEventListener('change', this.onChange);
    this.addEventListener('input', this.onInput);
    document.addEventListener('visibilitychange', this.onVisibility);
    this.buildSteps();
    this.actor = new WorkerActor(this.element('[data-worker-actor]'), this.config.steps.length);
    this.update();
    this.showTutorial(true);
  }
  disconnectedCallback() {
    this.stop();
    closeOutcome(this);
    this.removeEventListener('click', this.onClick);
    this.removeEventListener('change', this.onChange);
    this.removeEventListener('input', this.onInput);
    document.removeEventListener('visibilitychange', this.onVisibility);
  }
  buildSteps() {
    paintStepCards(this);
  }
  // Playback and user actions. This is the only layer that owns real timers.
  private onVisibility = () => {
    if (document.hidden) {
      this.stop();
      this.update();
    }
  };
  private stop() {
    clearInterval(this.timer);
    clearTimeout(this.retryTimer);
    clearTimeout(this.outcomeTimer);
    this.outcomeTimer = undefined;
    paintOutcomePending(this, false);
    this.actor?.stop();
    this.timer = undefined;
    this.retryTimer = undefined;
    this.retryStage = undefined;
    this.playing = false;
  }
  private start() {
    if (this.state.phase === 'incident' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.revealRetry();
      return;
    }
    this.resumeProcessing();
  }
  private revealRetry() {
    closeOutcome(this);
    this.stop();
    this.inspected = -1;
    this.retryStage = 'failure';
    this.update();
    this.element('[data-worker-journey]').scrollIntoView({
      block: 'center',
      behavior: 'smooth',
    });
    this.element<HTMLButtonElement>('.lab-dock [data-action=play]').focus({
      preventScroll: true,
    });
    // Let the player locate the interrupted step before showing the restart.
    // These timers only delay playback; the engine still owns all progress.
    this.retryTimer = setTimeout(() => {
      this.retryStage = 'restart';
      this.update();
      // The actor's journey back to station 01 occupies this playback delay.
      this.retryTimer = setTimeout(() => this.resumeProcessing(), WORKER_RETURN_MILLISECONDS);
    }, 1300);
  }
  private resumeProcessing() {
    closeOutcome(this);
    this.stop();
    this.notices = [];
    if (this.state.phase === 'incident') this.state = continueAfterIncident(this.state);
    if (['won', 'lost', 'duplicate'].includes(this.state.phase)) {
      this.state = initialState(this.config);
      this.runId++;
    }
    this.inspected = -1;
    this.playing = true;
    this.state = advance(this.state, this.definition.rules);
    if (this.state.phase !== 'running') this.stop();
    this.update();
    this.schedulePlayback();
  }
  private schedulePlayback() {
    clearInterval(this.timer);
    if (!this.playing) return;
    this.timer = setInterval(() => {
      this.state = advance(this.state, this.definition.rules);
      if (this.state.phase !== 'running') this.stop();
      this.update();
    }, TICK_MILLISECONDS / this.speed);
  }
  private reset() {
    closeOutcome(this);
    this.stop();
    this.notices = [];
    this.state = initialState(this.config);
    this.inspected = -1;
    this.runId++;
    this.update();
  }
  private beginGuide() {
    if (this.guide === 'off')
      this.backup = {
        config: structuredClone(this.config),
        state: structuredClone(this.state),
        inspected: this.inspected,
        personalizing: this.personalizing,
      };
    this.guide = this.definition.firstGuideStage;
    this.personalizing = false;
    this.config = this.definition.defaultConfig();
    this.syncStorageName();
    this.buildSteps();
    this.reset();
    this.element<HTMLButtonElement>('.lab-dock [data-action=play]').focus({
      preventScroll: true,
    });
  }
  private leaveGuide() {
    closeOutcome(this);
    this.stop();
    this.guide = 'off';
    if (this.backup) {
      this.config = this.backup.config;
      this.state = this.backup.state;
      this.inspected = this.backup.inspected;
      this.personalizing = this.backup.personalizing;
      this.backup = undefined;
      this.runId++;
      this.lastOutcome = this.outcomeKey();
      this.syncStorageName();
      this.buildSteps();
    }
  }
  private finishGuide() {
    closeOutcome(this);
    this.stop();
    this.guide = 'off';
    this.backup = undefined;
    this.notices = [];
  }
  private onClick = (event: Event) => {
    const clickedButton = (event.target as HTMLElement).closest<HTMLButtonElement>('button[data-action]');
    if (!clickedButton || clickedButton.disabled) return;
    const [action, value] = clickedButton.dataset.action!.split(':');
    if (action === 'play') {
      if (this.playing || this.retryStage) this.stop();
      else this.start();
    }
    if (action === 'speed' && PLAYBACK_SPEEDS.some((speed) => speed === Number(value))) {
      this.speed = Number(value);
      this.schedulePlayback();
    }
    if (action === 'reset') this.reset();
    if (action === 'inspect') {
      this.stop();
      this.inspected = Number(value);
    }
    if (action === 'personalize') {
      this.personalizing = !this.personalizing;
      this.stop();
    }
    if (action === 'guide') {
      if (this.guide === 'off') this.showTutorial();
      else revealGuide(this);
    }
    if (action === 'guide-focus' && this.guideTarget) {
      const target = this.querySelector<HTMLElement>(this.guideTarget);
      target?.scrollIntoView({
        block: 'center',
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      });
      target?.focus({ preventScroll: true });
    }
    if (action === 'walkthrough') this.beginGuide();
    if (action === 'tutorial-start') this.start();
    if (action === 'guide-close') {
      if (this.state.phase === 'won') this.finishGuide();
      else this.leaveGuide();
    }
    if (action === 'guide-finish') this.finishGuide();
    if (action === 'dismiss') closeOutcome(this);
    if (action === 'toast-close') this.notices = [];
    if (action === 'lesson') {
      closeOutcome(this);
      this.guide = this.definition.lessonStage(this);
    }
    this.update();
    if (action === 'lesson') revealGuide(this);
  };
  private onInput = (event: Event) => {
    const input = event.target as HTMLInputElement,
      key = input.dataset.label;
    if (!key) return;
    const value = input.value.slice(0, 64);
    if (key === 'api' || key === 'storage' || key === 'worker') this.labels[key] = value;
    else if (key.startsWith('job-')) this.labels.jobs[Number(key.slice(4))] = value;
    else if (key.startsWith('step-')) this.labels.steps[Number(key.slice(5))] = value;
    saveLabel(key, this.labels, this.definition.stepNamesKey, this.locale);
    this.update();
  };
  syncStorageName() {
    if (['Memoria RAM', 'RAM memory', 'Base de datos', 'Database'].includes(this.labels.storage))
      this.labels.storage = this.config.storage === 'ram' ? this.copy.ramMemory : this.copy.database;
    paintStorageName(this);
  }
  private onChange = (event: Event) => {
    const input = event.target as HTMLInputElement | HTMLSelectElement,
      key = input.dataset.setting;
    if (!key) return;

    this.definition.applySetting(this, key, input);
    this.reset();
  };
  replace(selector: string, html: string) {
    const node = this.element(selector);
    if (node.innerHTML === html) return false;
    node.innerHTML = html;
    return true;
  }
  private showTutorial(introduction = false) {
    this.stop();
    closeOutcome(this);
    paintTutorial(this, introduction);
  }
  private outcomeKey() {
    return `${this.runId}:${this.state.phase}:${this.state.tick}`;
  }
  private renderOutcome(revealed = false) {
    const state = this.state;
    if (!['incident', 'won', 'lost', 'duplicate'].includes(state.phase)) return;
    const key = this.outcomeKey();
    if (this.lastOutcome === key || this.outcomeTimer || this.retryStage) return;
    if (!revealed && state.phase !== 'won' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      // Let the character react before a dialog obscures the worker stage.
      paintOutcomePending(this, true);
      this.outcomeTimer = setTimeout(() => {
        this.outcomeTimer = undefined;
        paintOutcomePending(this, false);
        if (!this.isConnected || this.outcomeKey() !== key || this.retryStage) return;
        this.renderOutcome(true);
      }, 700);
      return;
    }
    this.lastOutcome = key;
    paintOutcome(this);
  }
  private award(id: AchievementId) {
    if (this.unlocked.has(id)) return;
    this.unlocked.add(id);
    this.notices.push(id);
    saveAchievements(this.unlocked);
  }
  private checkAchievements() {
    for (const id of this.definition.earnedAchievements(this.state)) this.award(id);
    paintAchievements(this, this.unlocked);
  }
  private update() {
    paintPaymentLab(this, this.actor);
    this.checkAchievements();
    // Closing a dialog restores focus to its opener, which scrolls; reveal the guide afterwards.
    this.renderOutcome();
    this.guideTarget = paintGuide(this);
  }
}
export function definePaymentLab(definition: PaymentLabDefinition) {
  if (customElements.get('payment-lab')) return;
  customElements.define(
    'payment-lab',
    class extends PaymentLab {
      readonly definition = definition;
    },
  );
}
