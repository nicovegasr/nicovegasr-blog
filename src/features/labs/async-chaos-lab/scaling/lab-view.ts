import { scalingAchievementCopy, scalingAchievementIds, type ScalingAchievementId } from './achievements';
import { callCopy, scalingName, type Names } from './content';
import { scalingCopy } from './copy';
import { scalingDiagram } from './diagram';
import { comparisonDialog, costDialog, namesDialog } from './dialogs';
import {
  AVAILABLE_WORKERS,
  MAXIMUM_CONCURRENCY_PER_WORKER,
  PAYMENT_COUNT,
  PLAYBACK_SPEEDS,
  WORKER_TEMPO_MILLISECONDS,
  scalingMetrics,
  scalingVerdict,
  type ScalingConfig,
  type ScalingState,
} from './engine';
import { number, teamLabel } from './format';
import { paintSteps, paintWorkers } from './painter';
import { rateLimitScene, trialResult, type ResultContext } from './result';
import type { Trial } from './session';
import { labFigure } from '../shared/figures';
import { button, labLocale } from '../shared/lab-ui';
import { escapeHtml } from '../shared/text';

interface ScalingBoard {
  readonly state: ScalingState;
  readonly config: ScalingConfig;
  readonly names: Names;
  readonly speed: number;
  readonly selectedJob: number;
  readonly history: readonly Trial[];
  readonly unlocked: ReadonlySet<ScalingAchievementId>;
}

export class ScalingView {
  private radioMarkup = '';
  private packets: HTMLButtonElement[] = [];

  constructor(private readonly root: HTMLElement) {}

  private get locale() {
    return labLocale(this.root);
  }

  private get copy() {
    return scalingCopy(this.locale);
  }

  private element<T extends HTMLElement = HTMLElement>(selector: string) {
    return this.root.querySelector<T>(selector)!;
  }

  mount(state: ScalingState, speed: number) {
    this.root.innerHTML = scalingDiagram(this.locale, speed);
    const pending = this.element('[data-location=pending]');
    this.packets = state.jobs.map((job) => {
      const packet = document.createElement('button');
      packet.type = 'button';
      packet.className = 'scaling-job';
      packet.dataset.action = `job:${job.id}`;
      packet.dataset.job = String(job.id);
      packet.textContent = `#${String(job.id).padStart(2, '0')}`;
      pending.append(packet);
      return packet;
    });
  }

  private renderNewAwards(newAwards: readonly ScalingAchievementId[]) {
    return `<div class="scaling-result-awards">${scalingAchievementIds
      .filter((id) => newAwards.includes(id))
      .map((id) => {
        const [title, description] = scalingAchievementCopy(this.locale)[id];
        return `<div class="lab-earned" data-earned="${id}"><span aria-hidden="true">✦</span><div><small class="lab-award-label">${this.copy.achievementUnlocked}</small><strong>${escapeHtml(title)}</strong><p>${escapeHtml(description)}</p></div></div>`;
      })
      .join('')}</div>`;
  }
  private renderAchievements(unlockedIds: ReadonlySet<ScalingAchievementId>) {
    this.element('[data-achievement-summary]').textContent =
      `✦ ${this.copy.sessionAchievements} · ${unlockedIds.size}/${scalingAchievementIds.length}`;
    this.element('[data-achievements]').innerHTML = scalingAchievementIds
      .map((id) => {
        const unlocked = unlockedIds.has(id);
        const [title, description] = scalingAchievementCopy(this.locale)[id];
        return `<article class="${unlocked ? 'is-unlocked' : ''}" data-achievement="${id}"><span aria-hidden="true">${unlocked ? '✦' : '◇'}</span><div><h3>${escapeHtml(title)}${unlocked ? ` <small>· ${this.copy.unlocked}</small>` : ''}</h3><p>${escapeHtml(description)}</p></div></article>`;
      })
      .join('');
  }

  private highlight(text: string, labels: Names) {
    const names = [...new Set([labels.api, labels.queue, labels.worker, ...labels.steps, ...labels.jobs])].sort(
      (name, otherName) => otherName.length - name.length,
    );
    const expression = new RegExp(
      `(${names.map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`,
      'g',
    );
    return text
      .split(expression)
      .map((part) => (names.includes(part) ? `<strong>${escapeHtml(part)}</strong>` : escapeHtml(part)))
      .join('');
  }
  render({ state, config, names, speed, selectedJob, history, unlocked }: ScalingBoard) {
    const metrics = scalingMetrics(state),
      playing = state.phase === 'running';
    this.root.dataset.phase = state.phase;
    this.root.style.setProperty('--scaling-worker-tempo', `${WORKER_TEMPO_MILLISECONDS / speed}ms`);
    this.root.classList.toggle('is-playing', playing);
    this.root.querySelectorAll<HTMLElement>('[data-name]').forEach((node) => {
      node.textContent = scalingName(names, node.dataset.name!);
    });
    this.element('[data-pending]').textContent = String(metrics.pending);
    this.element('[data-workers]').textContent = String(config.workers);
    this.element('[data-concurrency]').textContent = String(config.concurrencyPerWorker);
    this.element('[data-done]').textContent = `${metrics.completed}/${PAYMENT_COUNT}`;
    this.element('[data-time]').textContent = `${number(metrics.seconds, 1)} s`;
    this.element('[data-throughput]').textContent = `${number(metrics.throughput, 2)} ${this.copy.paymentsPerSecond}`;
    this.element('[data-occupied]').textContent = `${metrics.occupied}/${config.workers} ${this.copy.busy}`;
    this.element('[data-waiting]').textContent = `${metrics.waiting} ${this.copy.waitingForSlotStatus}`;
    this.element('[data-cost]').textContent = `${this.copy.cost} ${number(metrics.cost)} u`;
    this.element('[data-action=play]').textContent = playing
      ? this.copy.pause
      : state.phase === 'paused'
        ? this.copy.resume
        : state.phase === 'complete' || state.phase === 'rate-limited'
          ? this.copy.tryAgain
          : this.copy.processPaymentsAction;
    this.root
      .querySelectorAll<HTMLButtonElement | HTMLInputElement | HTMLSelectElement>('[data-config]')
      .forEach((control) => {
        control.disabled = playing;
      });
    this.element<HTMLButtonElement>('[data-action=less]').disabled = playing || config.workers === 1;
    this.element<HTMLButtonElement>('[data-action=more]').disabled = playing || config.workers === AVAILABLE_WORKERS;
    this.element<HTMLButtonElement>('[data-action=concurrency-less]').disabled =
      playing || config.concurrencyPerWorker === 1;
    this.element<HTMLButtonElement>('[data-action=concurrency-more]').disabled =
      playing || config.concurrencyPerWorker === MAXIMUM_CONCURRENCY_PER_WORKER;
    for (const playbackSpeed of PLAYBACK_SPEEDS)
      this.element(`[data-action="speed:${playbackSpeed}"]`).setAttribute(
        'aria-pressed',
        String(playbackSpeed === speed),
      );
    this.renderJobs(state, config, names, speed);
    const scene = { root: this.root, state, config, names, copy: this.copy, playing };
    paintWorkers(scene);
    this.element('[data-team-summary]').textContent = this.copy.teamOccupancy(
      metrics.occupied,
      config.workers,
      metrics.inFlight,
      config.workers * config.concurrencyPerWorker,
    );
    paintSteps(scene);
    this.renderRadio(state, config, names, selectedJob);
    this.renderAchievements(unlocked);
    this.renderTrials(history);
  }
  private renderJobs(state: ScalingState, config: ScalingConfig, names: Names, speed: number) {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    for (const job of state.jobs) {
      const packet = this.packets[job.id - 1]!;
      const location =
        job.status === 'pending' || job.status === 'done'
          ? job.status
          : job.status === 'running'
            ? `active-${job.step}`
            : `waiting-${Math.min(3, job.step)}`;
      const parent = this.element(`[data-location="${location}"]`);
      if (packet.parentElement !== parent) {
        const before = packet.getBoundingClientRect();
        packet.getAnimations().forEach((animation) => animation.cancel());
        parent.append(packet);
        const after = packet.getBoundingClientRect();
        if (!reduced && state.phase === 'running' && before.width)
          packet.animate(
            [
              {
                transform: `translate(${before.x - after.x}px, ${before.y - after.y}px)`,
                zIndex: 3,
              },
              { transform: 'translate(0,0)', zIndex: 3 },
            ],
            { duration: 210 / Math.sqrt(speed), easing: 'ease-out' },
          );
      }
      packet.dataset.status = job.status;
      packet.textContent = `#${String(job.id).padStart(2, '0')}${job.worker !== null ? ` · W${job.worker}` : ''}`;
      packet.title = `${names.jobs[job.id - 1]!} · ${job.status === 'done' ? this.copy.completeLabel : (names.steps[job.step] ?? '')}`;
      packet.setAttribute('aria-label', packet.title);
      const progress = job.status === 'running' ? 1 - (job.until - state.tick) / config.durations[job.step]! : 0;
      packet.style.setProperty('--progress', `${progress * 100}%`);
    }
    if (state.phase === 'ready') {
      const queue = this.element('[data-location="pending"]');
      for (const packet of this.packets) queue.append(packet);
    }
  }
  renderRadio(state: ScalingState, config: ScalingConfig, names: Names, selectedJob: number) {
    const metrics = scalingMetrics(state);
    let text = '';
    if (state.rateLimit)
      text = this.copy.http429QuotaExhaustedAtStep(names.steps[state.rateLimit.step]!, state.rateLimit.limit);
    else if (selectedJob) {
      const job = state.jobs[selectedJob - 1]!;
      text = `${names.jobs[job.id - 1]!} · ${job.status === 'done' ? this.copy.completeStatus : job.status === 'pending' ? this.copy.storedWaitingForWorker : `${names.steps[job.step]!} · ${job.status === 'waiting' ? (job.step === 0 ? this.copy.waitingForCpuWorkerValidatesOneAtATime : this.copy.waitingForSlotBeforeSending) : this.copy.runningNow}`}`;
    } else if (state.phase === 'ready')
      text =
        config.workers === 1 && config.concurrencyPerWorker === 1
          ? this.copy.customersWaitingForSingleWorker
          : this.copy.teamReadyPaymentsAtOnce(config.workers, config.concurrencyPerWorker);
    else if (state.phase === 'paused') text = this.copy.playbackPausedResumeWhereYouLeft;
    else if (metrics.steps.some((step) => step.waiting.length)) {
      const busiest = metrics.steps.reduce(
        (best, step, index) => (step.waiting.length > metrics.steps[best]!.waiting.length ? index : best),
        0,
      );
      text =
        busiest === 0
          ? this.copy.hasPaymentsWaitingForCpu(names.steps[0]!, metrics.steps[0]!.waiting.length)
          : this.copy.hasPaymentsWaitingForSlots(names.steps[busiest]!, metrics.steps[busiest]!.waiting.length);
    } else if (state.phase === 'complete')
      text = scalingVerdict(state).won ? this.copy.all24CompleteOnTime : this.copy.allArrivedCompareTimeAndCost;
    else if (config.workers * config.concurrencyPerWorker > 1 && metrics.completed >= 2)
      text = this.copy.thatsBetterTheQueueIsShrinking;
    else {
      const current = state.events.findLast((event) => event.kind === 'started');
      text = current
        ? this.copy.jobIsAtStepGreenShowsRunning(names.jobs[current.job - 1]!, names.steps[current.step]!)
        : '';
    }
    const html = this.highlight(text, names);
    if (this.radioMarkup !== html) {
      this.element('[data-radio]').innerHTML = html;
      this.radioMarkup = html;
    }
  }
  private renderTrials(history: readonly Trial[]) {
    this.element('[data-trials]').innerHTML = history.length
      ? history
          .slice(-4)
          .map(
            (trial) =>
              `<span class="scaling-trial ${trial.won ? 'is-won' : ''}">${teamLabel(trial.config)} <span>→</span> ${number(trial.seconds, 1)} s <small>· ${number(trial.cost)} u</small></span>`,
          )
          .join('')
      : `<small>${this.copy.yourResultsWillAppearHere}</small>`;
  }
  private modal(title: string, body: string, label: string, tone = 'call') {
    const dialog = this.element<HTMLDialogElement>('dialog');
    dialog.className = 'scaling-dialog';
    dialog.setAttribute('aria-labelledby', 'scaling-dialog-title');
    dialog.setAttribute('aria-describedby', 'scaling-dialog-text');
    dialog.dataset.tone = tone;
    dialog.innerHTML = `<header><span>${labFigure('phone')}${this.copy.onCallAsyncChaosLab}</span>${button('close', '×', `aria-label="${this.copy.close}"`)}</header><h2 id="scaling-dialog-title">${escapeHtml(title)}</h2><div id="scaling-dialog-text">${body}</div><footer>${button('modal-primary', label, 'class="scaling-primary"')}${button('close', this.copy.backToDiagram)}</footer>`;
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    dialog.querySelector<HTMLButtonElement>('[data-action=modal-primary]')?.focus({ preventScroll: true });
  }

  showIntroduction(names: Names) {
    const copy = callCopy('intro', names, this.locale);
    this.modal(
      copy.title,
      `<p>${this.highlight(copy.report, names)}</p><p class="scaling-call-hint">${this.highlight(copy.hint, names)}</p>`,
      copy.action,
    );
  }

  showResult(result: Omit<ResultContext, 'locale' | 'awards'>, awards: readonly ScalingAchievementId[]) {
    const context = { ...result, locale: this.locale, awards: this.renderNewAwards(awards) };
    const rejection = result.state.rateLimit;
    if (rejection) {
      const dialog = this.element<HTMLDialogElement>('dialog');
      dialog.className = 'lab-outcome';
      dialog.dataset.tone = 'loss';
      dialog.setAttribute('aria-labelledby', 'lab-outcome-title');
      dialog.setAttribute('aria-describedby', 'lab-outcome-text');
      dialog.innerHTML = rateLimitScene(context, rejection);
      dialog.showModal();
      dialog.querySelector<HTMLButtonElement>('[data-primary]')?.focus({ preventScroll: true });
      return;
    }
    const { title, body, tone } = trialResult(context);
    this.modal(title, body, this.copy.backToMySystem, tone);
  }

  showNames(names: Names) {
    this.modal(
      this.copy.makeItYourSystem,
      namesDialog(this.locale, names, (key) => scalingName(names, key)),
      this.copy.done,
    );
  }

  showCost(state: ScalingState, config: ScalingConfig) {
    this.modal(this.copy.payingForReservedCapacity, costDialog(this.locale, state, config), this.copy.gotIt);
  }

  showComparison(history: Trial[]) {
    this.modal(this.copy.sameWorkDifferentTeams, comparisonDialog(this.locale, history), this.copy.keepExperimenting);
  }
}
