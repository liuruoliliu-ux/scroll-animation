/* GSAP + ScrollTrigger. No build step; vendor files are included locally. */
(() => {
  'use strict';
  const demo = document.querySelector('#demo');
  const progress = document.querySelector('#progress');
  const fill = document.querySelector('#progress-fill');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let entrance;
  let forceMotion = false;
  const motionToggle = document.querySelector('#motion-toggle');

  const coreCode = `gsap.registerPlugin(ScrollTrigger);

// Respect the user's motion preference. Automatic cleanup on change.
const mm = gsap.matchMedia();
mm.add('(prefers-reduced-motion: no-preference)', () => {
  const tl = gsap.timeline({
    defaults: { duration: 1, ease: 'none' },
    scrollTrigger: {
      trigger: '#demo',
      start: 'top top',
      end: () => '+=' + window.innerHeight * 1.8,
      pin: true,
      scrub: 0.6,
      invalidateOnRefresh: true
    }
  });

  tl.from('.entrance-line', {
    yPercent: 110, autoAlpha: 0, stagger: 0.16
  }, 0)
    .from('.entrance-description', { y: 24, autoAlpha: 0 }, 0.35)
    .from('.entrance-shape', {
      y: 80, scale: 0.8, autoAlpha: 0, stagger: 0.18
    }, 0.6)
    .from('.stage-word, .stage-tag', {
      y: 30, autoAlpha: 0, stagger: 0.12
    }, 1.4);
});`;

  const dialog = document.querySelector('#code-dialog');
  document.querySelector('#code-content').textContent = coreCode;
  document.querySelectorAll('[data-code]').forEach(button => {
    button.addEventListener('click', () => dialog.showModal());
  });
  document.querySelector('#close-code').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
  const copyButton = document.querySelector('#copy-code');
  copyButton.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(coreCode);
      copyButton.textContent = '已复制 ✓';
    } catch {
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(document.querySelector('#code-content'));
      selection.removeAllRanges();
      selection.addRange(range);
      copyButton.textContent = '已选中，请手动复制';
    }
    window.setTimeout(() => { copyButton.innerHTML = '复制代码 <span aria-hidden="true">⧉</span>'; }, 2200);
  });

  for (const id of ['start', 'replay']) {
    document.getElementById(id).addEventListener('click', event => {
      event.preventDefault();
      // ScrollTrigger positions account for the pin spacer, including after resize.
      const top = entrance?.scrollTrigger?.start ?? (demo.getBoundingClientRect().top + window.scrollY);
      window.scrollTo({ top, behavior: reducedMotion.matches && !forceMotion ? 'instant' : 'smooth' });
    });
  }

  if (!window.gsap || !window.ScrollTrigger) {
    document.querySelector('#load-error').hidden = false;
    return;
  }

  gsap.registerPlugin(ScrollTrigger);
  const mm = gsap.matchMedia();
  motionToggle.addEventListener('click', () => {
    forceMotion = !forceMotion;
    gsap.matchMediaRefresh();
    if (forceMotion && entrance) window.scrollTo({ top: entrance.scrollTrigger.start, behavior: 'instant' });
  });
  const updateProgress = value => {
    const percent = Math.round(value * 100);
    progress.value = `${String(percent).padStart(3, '0')}%`;
    fill.style.transform = `scaleX(${value})`;
  };

  mm.add({
    desktop: '(min-width: 601px)',
    mobile: '(max-width: 600px)',
    reduce: '(prefers-reduced-motion: reduce)'
  }, context => {
    motionToggle.hidden = !context.conditions.reduce;
    motionToggle.textContent = forceMotion ? '恢复静态展示' : '开启动画';
    motionToggle.setAttribute('aria-pressed', String(forceMotion));
    if (context.conditions.reduce && !forceMotion) {
      entrance = undefined;
      updateProgress(1);
      document.querySelector('#motion-label').textContent = '已遵循系统设置 · 静态展示';
      return;
    }
    document.querySelector('#motion-label').textContent = '由你的滚动驱动';
    const mobile = context.conditions.mobile;
    entrance = gsap.timeline({
      defaults: { duration: 1, ease: 'none' },
      onUpdate() { updateProgress(this.progress()); },
      scrollTrigger: {
        id: 'entrance',
        trigger: demo,
        start: 'top top',
        end: () => `+=${Math.round(window.innerHeight * (mobile ? 1.5 : 1.8))}`,
        pin: true,
        scrub: 0.6,
        invalidateOnRefresh: true
      }
    });
    // Animate children, leaving the pinned element and its layout unchanged.
    entrance
      .from('.entrance-line', { yPercent: 110, autoAlpha: 0, stagger: 0.16 }, 0)
      .from('.entrance-description', { y: 24, autoAlpha: 0 }, 0.35)
      .from('.entrance-shape', { y: mobile ? 50 : 80, scale: 0.8, autoAlpha: 0, stagger: 0.18 }, 0.6)
      .from('.step', { autoAlpha: 0.25, stagger: 0.35 }, 0.4)
      .from('.stage-word, .stage-tag', { y: 30, autoAlpha: 0, stagger: 0.12 }, 1.4)
      .to({}, { duration: 0.3 }); // A short scroll hold at the completed composition.
    updateProgress(entrance.progress());
  });

  document.fonts.ready.then(() => ScrollTrigger.refresh());
  // matchMedia owns and reverts every timeline and trigger on breakpoint changes.
  window.addEventListener('pagehide', event => {
    if (!event.persisted) mm.revert();
  });
})();
