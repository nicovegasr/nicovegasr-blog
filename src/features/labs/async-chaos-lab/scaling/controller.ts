import { eligibleAchievements } from './achievements';
import type { ScalingAchievementId } from './achievements';
import {
  createScaling,
  isHttpStep,
  MAXIMUM_RATE_LIMIT,
  MAXIMUM_STEP_CAPACITY,
  pauseScaling,
  playScaling,
  scalingDefaults,
  scalingMetrics,
  scalingVerdict,
  tickScaling,
  AVAILABLE_WORKERS,
  MAXIMUM_CONCURRENCY_PER_WORKER,
  TICK_MILLISECONDS,
} from './engine';
import type { ScalingConfig } from './engine';
import { scalingName, scalingNames } from './content';
import type { Names } from './content';
import { cleanLabel } from '../shared/text';
import { labLocale } from '../shared/lab-ui';
import { MAXIMUM_RESTORED_TRIALS, restoreAchievements, restoreSession, saveAchievements, saveSession } from './session';
import type { Trial } from './session';
import { ScalingView } from './lab-view';

class QueueScaling extends HTMLElement {
  private readonly view = new ScalingView(this);
  private config = scalingDefaults();
  private state = createScaling();
  private names!: Names;
  private history: Trial[] = [];
  private unlocked = new Set<ScalingAchievementId>();
  private newAwards: ScalingAchievementId[] = [];
  private timer: ReturnType<typeof setInterval> | undefined;
  private speed = 1;
  private selectedJob = 0;
  private modalAction: (() => void) | undefined;
  private get locale() {
    return labLocale(this);
  }
  private element<T extends HTMLElement = HTMLElement>(selector: string) {
    return this.querySelector<T>(selector)!;
  }

  connectedCallback() {
    ({ names: this.names, history: this.history } = restoreSession(scalingNames(this.locale), this.locale));
    this.unlocked = restoreAchievements();
    this.view.mount(this.state, this.speed);
    this.addEventListener('click', this.onClick);
    this.addEventListener('input', this.onInput);
    this.element<HTMLDialogElement>('dialog').addEventListener('close', this.onDialogClosed);
    document.addEventListener('visibilitychange', this.onVisibility);
    this.render();
    this.prepareModal();
    this.view.showIntroduction(this.names);
  }
  disconnectedCallback() {
    this.stopTimer();
    this.querySelector<HTMLDialogElement>('dialog')?.close();
    this.removeEventListener('click', this.onClick);
    this.removeEventListener('input', this.onInput);
    document.removeEventListener('visibilitychange', this.onVisibility);
  }
  private checkAchievements() {
    this.newAwards = eligibleAchievements(this.state).filter((id) => !this.unlocked.has(id));
    this.newAwards.forEach((id) => this.unlocked.add(id));
    saveAchievements(this.unlocked);
  }
  private stopTimer() {
    if (this.timer) clearInterval(this.timer);
    this.timer = undefined;
  }
  private pause() {
    this.stopTimer();
    this.state = pauseScaling(this.state);
    this.render();
  }
  private start() {
    this.newAwards = [];
    if (this.state.phase === 'complete' || this.state.phase === 'rate-limited') {
      this.state = createScaling(this.config);
    }
    this.state = playScaling(this.state);
    this.stopTimer();
    this.timer = setInterval(() => this.advance(), TICK_MILLISECONDS / this.speed);
    this.render();
  }
  private advance() {
    this.state = tickScaling(this.state);
    if (this.state.phase === 'complete' || this.state.phase === 'rate-limited') {
      this.stopTimer();
      this.checkAchievements();
      const metrics = scalingMetrics(this.state);
      const verdict = scalingVerdict(this.state);
      this.history.push({
        config: structuredClone(this.config),
        seconds: metrics.seconds,
        cost: metrics.cost,
        completed: metrics.completed,
        waitingSeconds: metrics.waitingSeconds,
        rateLimitedStep: this.state.rateLimit?.step ?? null,
        won: verdict.won,
      });
      this.history = this.history.slice(-MAXIMUM_RESTORED_TRIALS);
      saveSession(this.names, this.history, this.locale);
      this.render();
      this.showResult();
      return;
    }
    this.render();
  }
  private configure(change: (config: ScalingConfig) => void) {
    if (this.state.phase === 'running') return;
    const config = structuredClone(this.config);
    change(config);
    this.state = createScaling(config);
    this.config = config;
    this.selectedJob = 0;
    this.render();
  }
  private onVisibility = () => {
    if (document.hidden && this.state.phase === 'running') this.pause();
  };
  private onDialogClosed = () => {
    this.modalAction = undefined;
  };
  private onClick = (event: Event) => {
    const target = (event.target as HTMLElement).closest<HTMLButtonElement>('button[data-action]');
    if (!target || target.disabled) return;
    const [action, value] = target.dataset.action!.split(':');
    if (action === 'play') {
      if (this.state.phase === 'running') this.pause();
      else this.start();
    }
    if (action === 'reset') {
      this.stopTimer();
      this.state = createScaling(this.config);
      this.selectedJob = 0;
      this.render();
    }
    if (action === 'more' || action === 'less')
      this.configure((config) => {
        config.workers = Math.min(AVAILABLE_WORKERS, Math.max(1, config.workers + (action === 'more' ? 1 : -1)));
      });
    if (action === 'concurrency-more' || action === 'concurrency-less')
      this.configure((config) => {
        config.concurrencyPerWorker = Math.min(
          MAXIMUM_CONCURRENCY_PER_WORKER,
          Math.max(1, config.concurrencyPerWorker + (action === 'concurrency-more' ? 1 : -1)),
        );
      });
    if (action === 'speed') {
      this.speed = Number(value);
      if (this.state.phase === 'running') this.start();
      else this.render();
    }
    if (action === 'grow' || action === 'shrink') {
      const step = Number(value);
      this.configure((config) => {
        config.capacities[step] = Math.max(
          1,
          Math.min(MAXIMUM_STEP_CAPACITY, config.capacities[step]! + (action === 'grow' ? 1 : -1)),
        );
      });
    }
    if ((action === 'rate-more' || action === 'rate-less') && isHttpStep(Number(value))) {
      const step = Number(value) as 1 | 3;
      this.configure((config) => {
        config.rateLimits[step] = Math.max(
          1,
          Math.min(MAXIMUM_RATE_LIMIT, config.rateLimits[step] + (action === 'rate-more' ? 1 : -1)),
        );
      });
    }
    if (action === 'job') {
      this.selectedJob = Number(value);
      this.view.renderRadio(this.state, this.config, this.names, this.selectedJob);
    }
    if (action === 'worker') {
      this.selectedJob = this.state.jobs.find((job) => job.worker === Number(value))?.id ?? 0;
      this.view.renderRadio(this.state, this.config, this.names, this.selectedJob);
    }
    if (action === 'names') {
      this.prepareModal();
      this.view.showNames(this.names);
    }
    if (action === 'compare') {
      this.prepareModal();
      this.view.showComparison(this.history);
    }
    if (action === 'replay') {
      const trial = this.history[Number(value)];
      if (trial) {
        this.element<HTMLDialogElement>('dialog').close();
        this.configure((config) => Object.assign(config, structuredClone(trial.config)));
      }
    }
    if (action === 'cost') {
      this.prepareModal();
      this.view.showCost(this.state, this.config);
    }
    if (action === 'close') this.element<HTMLDialogElement>('dialog').close();
    if (action === 'modal-primary') {
      const callback = this.modalAction;
      this.element<HTMLDialogElement>('dialog').close();
      callback?.();
    }
  };
  private onInput = (event: Event) => {
    const input = event.target as HTMLInputElement;
    const key = input.dataset.rename;
    if (!key) return;
    const value = cleanLabel(input.value, scalingName(this.names, key));
    if (key.startsWith('step-')) this.names.steps[Number(key.slice(5))] = value;
    else if (key.startsWith('job-')) this.names.jobs[Number(key.slice(4))] = value;
    else this.names[key as 'api' | 'queue' | 'worker'] = value;
    saveSession(this.names, this.history, this.locale);
    this.render();
  };
  private render() {
    this.view.render({
      state: this.state,
      config: this.config,
      names: this.names,
      speed: this.speed,
      selectedJob: this.selectedJob,
      history: this.history,
      unlocked: this.unlocked,
    });
  }
  private prepareModal(callback?: () => void) {
    this.pause();
    this.modalAction = callback;
  }
  private showResult() {
    this.prepareModal(
      this.state.rateLimit ? undefined : () => this.element('[data-action=play]').focus({ preventScroll: true }),
    );
    this.view.showResult(
      { state: this.state, config: this.config, names: this.names, history: this.history },
      this.newAwards,
    );
  }
}

if (!customElements.get('scaling-lab')) customElements.define('scaling-lab', QueueScaling);
