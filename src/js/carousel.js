// Services carousel: moves one card, rests, moves one card, rests, forever, always to the left.
// Cards are duplicated once; when the glide passes the originals it wraps to the identical
// position, so the loop never jumps. Arrow buttons move by one card. Hover/focus pauses.
(() => {
  const list = document.querySelector(".uc-list");
  if (!list) return;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const originals = Array.from(list.querySelectorAll(".uc"));

  originals.forEach((card) => {
    const copy = card.cloneNode(true);
    copy.setAttribute("aria-hidden", "true");
    copy.querySelectorAll("a").forEach((a) => a.setAttribute("tabindex", "-1"));
    list.appendChild(copy);
  });

  const HOLD = 2200;  // rest between moves, ms
  const MOVE = 700;   // duration of one move, ms
  const gap = () => parseFloat(getComputedStyle(list).columnGap || 0);
  const cardStep = () => originals[0].getBoundingClientRect().width + gap();
  const loopWidth = () => originals.length * cardStep();

  let pos = list.scrollLeft;
  let paused = false, visible = true, nudge = null, nextAt = performance.now() + HOLD;
  const wrap = () => { const w = loopWidth(); pos = ((pos % w) + w) % w; };
  const sync = () => { pos = list.scrollLeft; };

  const startMove = (dir, now) => {
    if (!nudge) sync();
    if (dir < 0 && pos < cardStep()) pos += loopWidth();
    nudge = { from: pos, to: pos + cardStep() * dir, t0: now, ms: MOVE };
  };

  const frame = (now) => {
    if (nudge) {
      const p = Math.min(1, (now - nudge.t0) / nudge.ms);
      const e = p < .5 ? 4 * p ** 3 : 1 - Math.pow(-2 * p + 2, 3) / 2;
      pos = nudge.from + (nudge.to - nudge.from) * e;
      list.scrollLeft = pos;
      if (p >= 1) { nudge = null; wrap(); list.scrollLeft = pos; nextAt = now + HOLD; }
    } else if (!paused && visible && !reduce.matches && !document.hidden && now >= nextAt) {
      startMove(1, now);
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);

  document.querySelectorAll(".uc-btn").forEach((b) =>
    b.addEventListener("click", () => {
      const dir = Number(b.dataset.dir);
      if (reduce.matches) { sync(); pos += cardStep() * dir; wrap(); list.scrollLeft = pos; return; }
      startMove(dir, performance.now());
    })
  );

  // After a manual swipe or trackpad scroll, settle on the nearest card so none is left half-cut.
  let settleTimer = 0;
  const settle = () => {
    if (nudge || touching) return;
    sync();
    const step = cardStep();
    const to = Math.round(pos / step) * step;
    if (Math.abs(to - pos) > 1) nudge = { from: pos, to, t0: performance.now(), ms: 250 };
  };
  list.addEventListener("scroll", () => {
    if (nudge) return;
    clearTimeout(settleTimer);
    settleTimer = setTimeout(settle, 140);
  }, { passive: true });

  let touching = false;
  const pause = () => { paused = true; };
  const resume = () => { sync(); paused = false; nextAt = performance.now() + HOLD; };
  const section = list.closest("section");
  section.addEventListener("mouseenter", pause);
  section.addEventListener("mouseleave", resume);
  section.addEventListener("focusin", pause);
  section.addEventListener("focusout", resume);
  let touchTimer = 0;
  list.addEventListener("touchstart", () => { touching = true; clearTimeout(touchTimer); pause(); }, { passive: true });
  list.addEventListener("touchend", () => { touching = false; clearTimeout(settleTimer); settleTimer = setTimeout(settle, 200); clearTimeout(touchTimer); touchTimer = setTimeout(resume, 2000); }, { passive: true });
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) sync(); }, { threshold: 0.2 }).observe(section);
})();
