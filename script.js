/**
 * ChoreoCore™ v1.0 — Zero-Dependency UI Choreography Engine
 * Solves Context Loss (FLIP), Cognitive Overload (Peripheral Dimming),
 * and Motion Accessibility (Adaptive Velocity Profiles).
 */
class ChoreoEngine {
  constructor(options = {}) {
    this.profiles = {
      guided: { duration: 420, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', stagger: 55 },
      snappy: { duration: 190, easing: 'cubic-bezier(0.2, 0, 0, 1)', stagger: 25 },
      reduced: { duration: 0, easing: 'linear', stagger: 0 }
    };

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.profileName = prefersReduced ? 'reduced' : (options.profile || 'guided');
    this.onEvent = options.onEvent || (() => {});
    this.activeAnimation = null;

    // Listen to OS accessibility changes in real time
    window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', (e) => {
      if (e.matches) this.setProfile('reduced', 'OS Reduced-Motion detected');
    });
  }

  get config() {
    return this.profiles[this.profileName];
  }

  setProfile(name, reason = 'Manual switch') {
    if (!this.profiles[name]) return;
    this.profileName = name;
    document.body.setAttribute('data-motion-profile', name);
    this.log(`PROFILE -> ${name.toUpperCase()} (${this.config.duration}ms) [${reason}]`);
  }

  log(message) {
    const time = new Date().toLocaleTimeString([], { hour12: false, minute: '2-digit', second: '2-digit' });
    this.onEvent(`[${time}] ${message}`);
  }

  /**
   * Staggered GPU Entrance for collections of UI elements
   */
  staggerIn(elements) {
    const { duration, easing, stagger } = this.config;
    if (duration === 0) return;

    Array.from(elements).forEach((el, index) => {
      el.animate(
        [
          { opacity: 0, transform: 'translateY(14px) scale(0.98)' },
          { opacity: 1, transform: 'translateY(0) scale(1)' }
        ],
        {
          duration,
          delay: index * stagger,
          easing,
          fill: 'backwards'
        }
      );
    });

    this.log(`STAGGER: Choreographed ${elements.length} nodes (+${stagger}ms offset)`);
  }

  /**
   * FLIP Spatial Transition: Morphs sourceCard -> targetStage cleanly on GPU
   */
  flipExpand(sourceEl, targetEl, stageContainer, onBeforeShow) {
    if (this.activeAnimation) this.activeAnimation.cancel();

    // 1. FIRST: Capture source card bounding box
    const firstRect = sourceEl.getBoundingClientRect();

    // 2. LAST: Reveal target stage and measure its destination box
    if (onBeforeShow) onBeforeShow();
    targetEl.hidden = false;
    stageContainer.classList.add('is-focused');
    const lastRect = targetEl.getBoundingClientRect();

    const { duration, easing } = this.config;
    if (duration === 0) {
      this.log(`INSTANT FOCUS: ${sourceEl.dataset.choreoCard} (Reduced Motion)`);
      return;
    }

    // 3. INVERT: Compute delta transform from target back to source
    const dx = firstRect.left - lastRect.left;
    const dy = firstRect.top - lastRect.top;
    const sx = firstRect.width / lastRect.width;
    const sy = firstRect.height / lastRect.height;

    // 4. PLAY: Animate purely on transform & opacity (60/120fps, zero reflow)
    this.activeAnimation = targetEl.animate(
      [
        {
          transformOrigin: 'top left',
          transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`,
          opacity: 0.45
        },
        {
          transformOrigin: 'top left',
          transform: 'translate(0, 0) scale(1, 1)',
          opacity: 1
        }
      ],
      { duration, easing }
    );

    this.log(`FLIP EXPAND: ${sourceEl.dataset.choreoCard} -> Stage (${duration}ms, GPU)`);
  }

  /**
   * Reverse FLIP: Morphs targetStage smoothly back to its origin card
   */
  flipCollapse(sourceEl, targetEl, stageContainer, onComplete) {
    if (this.activeAnimation) this.activeAnimation.cancel();

    const { duration, easing } = this.config;
    stageContainer.classList.remove('is-focused');

    if (duration === 0 || !sourceEl) {
      targetEl.hidden = true;
      if (onComplete) onComplete();
      return;
    }

    const firstRect = targetEl.getBoundingClientRect();
    const lastRect = sourceEl.getBoundingClientRect();

    const dx = lastRect.left - firstRect.left;
    const dy = lastRect.top - firstRect.top;
    const sx = lastRect.width / firstRect.width;
    const sy = lastRect.height / firstRect.height;

    this.activeAnimation = targetEl.animate(
      [
        {
          transformOrigin: 'top left',
          transform: 'translate(0, 0) scale(1, 1)',
          opacity: 1
        },
        {
          transformOrigin: 'top left',
          transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`,
          opacity: 0
        }
      ],
      { duration: Math.round(duration * 0.85), easing }
    );

    this.activeAnimation.onfinish = () => {
      targetEl.hidden = true;
      if (onComplete) onComplete();
      this.log(`FLIP COLLAPSE: Returned spatial context to ${sourceEl.dataset.choreoCard}`);
    };
  }
}

/* ============================================================================
   Application Wiring & Enterprise Showcase Interactions
   ============================================================================ */
document.addEventListener('DOMContentLoaded', () => {
  const telemetryLog = document.getElementById('telemetry-log');
  const hudLabel = document.getElementById('hud-profile-label');
  const stageContainer = document.getElementById('workspace-stage');
  const detailStage = document.getElementById('detail-stage');
  const closeStageBtn = document.getElementById('close-stage');
  const cards = Array.from(document.querySelectorAll('[data-choreo-card]'));

  let activeCard = null;

  const choreo = new ChoreoEngine({
    profile: 'guided',
    onEvent: (msg) => {
      const li = document.createElement('li');
      li.textContent = msg;
      telemetryLog.prepend(li);
      while (telemetryLog.children.length > 5) {
        telemetryLog.removeChild(telemetryLog.lastChild);
      }
    }
  });

  // Initial Entrance Choreography
  choreo.staggerIn(cards);

  // Velocity Profile Switcher
  const profileButtons = document.querySelectorAll('[data-set-profile]');
  function updateProfileUI(profileName) {
    choreo.setProfile(profileName);
    profileButtons.forEach((btn) => btn.classList.toggle('active', btn.dataset.setProfile === profileName));
    hudLabel.textContent = `${profileName.toUpperCase()} • ${choreo.config.duration}ms`;
  }

  profileButtons.forEach((btn) => {
    btn.addEventListener('click', () => updateProfileUI(btn.dataset.setProfile));
  });

  // Open Card into Detail Stage
  function openCard(card) {
    activeCard = card;
    choreo.flipExpand(card, detailStage, stageContainer, () => {
      document.getElementById('stage-tag').textContent = card.querySelector('.card-tag').textContent;
      document.getElementById('stage-title').textContent = card.dataset.title;
      document.getElementById('stage-metric').textContent = card.dataset.metric;
      document.getElementById('stage-delta').textContent = card.dataset.delta;
      document.getElementById('stage-insight').textContent = card.dataset.insight;

      const actionsWrap = document.getElementById('stage-actions');
      actionsWrap.innerHTML = '';
      card.dataset.actions.split(',').forEach((label, idx) => {
        const btn = document.createElement('button');
        btn.className = idx === 0 ? 'action-btn' : 'action-btn secondary';
        btn.textContent = label.trim();
        btn.addEventListener('click', () => choreo.log(`ACTION EXECUTED: "${label.trim()}"`));
        actionsWrap.appendChild(btn);
      });
    });

    closeStageBtn.focus();
  }

  function closeStage() {
    if (!activeCard || detailStage.hidden) return;
    const returnCard = activeCard;
    activeCard = null;
    choreo.flipCollapse(returnCard, detailStage, stageContainer, () => {
      returnCard.focus();
    });
  }

  cards.forEach((card) => {
    card.addEventListener('click', () => openCard(card));
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openCard(card);
      }
    });
  });

  closeStageBtn.addEventListener('click', closeStage);

  // Domain Filter Tabs with Staggered Choreography
  const filterTabs = document.querySelectorAll('[data-filter]');
  filterTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      if (!detailStage.hidden) closeStage();

      filterTabs.forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');

      const filter = tab.dataset.filter;
      const visibleCards = [];

      cards.forEach((card) => {
        const match = filter === 'all' || card.dataset.category === filter;
        card.classList.toggle('is-hidden-filter', !match);
        if (match) visibleCards.push(card);
      });

      choreo.staggerIn(visibleCards);
    });
  });

  // Command Palette (Ctrl+K / Cmd+K)
  const cmdOverlay = document.getElementById('cmd-overlay');
  const cmdTrigger = document.getElementById('cmd-trigger');
  const cmdInput = document.getElementById('cmd-input');
  const cmdList = document.getElementById('cmd-list');

  const commands = [
    ...cards.map((c) => ({
      label: `Inspect: ${c.dataset.title}`,
      type: 'METRIC',
      run: () => openCard(c)
    })),
    { label: 'Mode: Guided Flow (420ms)', type: 'PROFILE', run: () => updateProfileUI('guided') },
    { label: 'Mode: Executive Snappy (190ms)', type: 'PROFILE', run: () => updateProfileUI('snappy') },
    { label: 'Mode: Accessible Reduced Motion (0ms)', type: 'PROFILE', run: () => updateProfileUI('reduced') }
  ];

  function renderCommands(query = '') {
    cmdList.innerHTML = '';
    const filtered = commands.filter((c) => c.label.toLowerCase().includes(query.toLowerCase()));
    filtered.forEach((cmd, idx) => {
      const li = document.createElement('li');
      li.className = `cmd-item ${idx === 0 ? 'selected' : ''}`;
      li.innerHTML = `<span>${cmd.label}</span><span class="cmd-type">${cmd.type}</span>`;
      li.addEventListener('click', () => {
        closePalette();
        cmd.run();
      });
      cmdList.appendChild(li);
    });
  }

  function openPalette() {
    cmdOverlay.hidden = false;
    cmdInput.value = '';
    renderCommands();
    cmdInput.focus();
    choreo.log('INTENT: Command Palette opened');
  }

  function closePalette() {
    cmdOverlay.hidden = true;
  }

  cmdTrigger.addEventListener('click', openPalette);
  cmdInput.addEventListener('input', (e) => renderCommands(e.target.value));
  cmdOverlay.addEventListener('click', (e) => {
    if (e.target === cmdOverlay) closePalette();
  });

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      cmdOverlay.hidden ? openPalette() : closePalette();
    } else if (e.key === 'Escape') {
      if (!cmdOverlay.hidden) closePalette();
      else if (!detailStage.hidden) closeStage();
    }
  });
});