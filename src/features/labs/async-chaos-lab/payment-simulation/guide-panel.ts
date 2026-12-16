import type { PaintedPaymentLab, PaymentLabView } from './lab-view';
import type { GuideBeat } from './guide';
import { button } from '../shared/lab-ui';
import { escapeHtml } from '../shared/text';

export function guidePanel(lab: PaymentLabView, beat: GuideBeat) {
  let action = '';
  if (beat.target) action = button('guide-focus', lab.copy.showThisChoice);
  else if (lab.state.phase === 'won') action = button('guide-finish', lab.copy.keepExperimenting);
  else if (['lost', 'duplicate'].includes(lab.state.phase)) action = button('lesson', lab.copy.changeTheDesign);
  const optional = lab.definition.guideOptionalAction(lab);
  return /* HTML */ `<header class="lab-guide-header">
      <span>${lab.copy.guidedWalkthroughHeading} <span class="lab-guide-chapter">${beat.chapter}/4</span></span
      ><button
        type="button"
        data-action="guide-close"
        title="${lab.state.phase === 'won' ? lab.copy.leaveAndKeepTheResult : lab.copy.leaveAndRestorePreviousTrial}"
      >
        ${lab.copy.leaveWalkthrough} ×
      </button>
    </header>
    <div class="lab-guide-body">
      <div class="lab-guide-story">
        <h2>${escapeHtml(beat.title)}</h2>
        <p>${escapeHtml(beat.story)}</p>
      </div>
      <div class="lab-guide-next">
        <span class="lab-eyebrow">${lab.copy.now}</span>
        <p id="lab-guide-task" role="status" aria-live="polite">${escapeHtml(beat.task)}</p>
        ${action || optional ? /* HTML */ `<div class="lab-guide-actions">${action}${optional}</div>` : ''}
      </div>
    </div>`;
}

/** On short screens the diagram and its explanation do not fit together; the explanation wins. */
export function revealGuide(lab: PaintedPaymentLab, focus = true) {
  const guide = lab.element('[data-guide]');
  guide.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  if (focus) guide.focus({ preventScroll: true });
}

export function paintGuide(lab: PaintedPaymentLab) {
  for (const node of lab.querySelectorAll('[data-guide-focus]')) {
    node.removeAttribute('data-guide-focus');
    node.removeAttribute('aria-describedby');
  }
  let target = '';
  if (lab.guide === 'off') {
    lab.replace('[data-guide]', '');
    return target;
  }
  const beat = lab.definition.guideBeat({
    locale: lab.locale,
    stage: lab.guide,
    state: lab.state,
    playing: lab.playing,
    worker: lab.name('worker'),
    api: lab.name('api'),
    job: lab.job(Math.max(0, lab.state.active)),
    chargeStep: lab.step(1),
    lastStep: lab.step(lab.config.steps.length - 1),
    steps: lab.config.steps.map((_, index) => lab.step(index)),
  });
  const targets = {
    storage: '[data-setting=storage]',
    identity: '[data-setting=protect]',
    charge: '[data-setting="remember-1"]',
    steps: '[data-setting^="remember-"]:not(:checked)',
  };
  if (beat.target) {
    target =
      beat.target === 'provider'
        ? `[data-setting="provider-${lab.guide === 'email' ? lab.config.steps.length - 1 : lab.state.step}"]`
        : targets[beat.target];
    const node = lab.querySelector<HTMLElement>(target);
    node?.closest<HTMLElement>('[popover]')?.showPopover();
    node?.setAttribute('data-guide-focus', 'true');
    node?.setAttribute('aria-describedby', 'lab-guide-task');
  }
  const changed = lab.replace('[data-guide]', guidePanel(lab, beat));
  if (changed) revealGuide(lab, false);
  return target;
}
