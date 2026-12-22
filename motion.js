// Shared motion base. Every move is short (700 ms at most for numbers and bars, the rest under 400 ms),
// runs once, never loops and never blocks a tap. Under prefers-reduced-motion nothing moves:
// each helper checks `calm.matches` at call time and applies the end state at once.
// Button press and sheet slide live in styles.css; this file holds the moves CSS cannot do.

export const calm = typeof window !== "undefined" && typeof window.matchMedia === "function"
  ? window.matchMedia("(prefers-reduced-motion: reduce)")
  : { matches: true };

const EASE_OUT = "cubic-bezier(0.23, 1, 0.32, 1)";
const T = { bar: 700, count: 700, tab: 260, enter: 300, leave: 220, pulse: 260, slide: 300 };
const RESUME_GAP = 500;
// The phone shows its start screen over the page for a moment; moves wait until it is gone.
const START = 500;
const startWait = () => Math.max(0, START - performance.now());

// One place that decides if a move plays. Returns the animation, or null when it is skipped.
function play(node, keyframes, options) {
  if (calm.matches || document.hidden || !node.animate) return null;
  const wait = startWait();
  const held = wait > 0 ? { delay: (options.delay ?? 0) + wait, fill: "backwards" } : {};
  return node.animate(keyframes, { easing: EASE_OUT, ...options, ...held });
}

// Counts a number from `from` to `value`. The first call on a node uses the shown value as `from`.
export function countTo(node, value, from = Number(node.dataset.value ?? value)) {
  node.dataset.value = value;
  cancelAnimationFrame(node.frame);
  if (from === value || calm.matches || document.hidden) return void (node.textContent = String(value));
  const start = performance.now() + startWait();
  node.textContent = String(from);
  const step = (now) => {
    const t = Math.max(0, Math.min(1, (now - start) / T.count));
    node.textContent = String(Math.round(from + (value - from) * (1 - (1 - t) ** 3)));
    if (t < 1) node.frame = requestAnimationFrame(step);
  };
  node.frame = requestAnimationFrame(step);
}

// A bar grows from `from` (default empty) to `to` (0..1) along one axis: "X" from the left, "Y" from the bottom.
export function grow(node, to, axis = "X", delay = 0, duration = T.bar, from = 0) {
  const ms = Math.min(duration, T.bar);
  return play(node, [
    { transform: `scale${axis}(${from})`, transformOrigin: axis === "X" ? "left" : "bottom" },
    { transform: `scale${axis}(${to})`, transformOrigin: axis === "X" ? "left" : "bottom" },
  ], { duration: ms, delay, fill: delay > 0 ? "backwards" : "none" });
}

// The ring draws itself from `from` (default empty) to the dash offset it already has (pathLength is 100).
export function growStroke(node, offset, from = 100) {
  return play(node, [{ strokeDashoffset: from }, { strokeDashoffset: offset }], { duration: T.bar });
}

// New rows and cards fade in and rise a little, one after another; only the first few stagger.
export function enter(nodes) {
  [...nodes].forEach((node, i) => play(node, [
    { opacity: 0, transform: "translateY(18px)" },
    { opacity: 1, transform: "none" },
  ], { duration: T.enter, delay: Math.min(i, 6) * 60, fill: "backwards" }));
}

// Fallback for browsers without View Transitions: the new screen slides in from its side.
export function slide(node, dir = "forward") {
  const x = dir === "back" ? -44 : 44;
  return play(node, [{ opacity: 0, transform: `translateX(${x}px)` }, { opacity: 1, transform: "none" }], { duration: T.slide });
}

// Tells the app when it comes back. A visible page that was hidden before calls `onReturn`;
// a plain focus calls `onFocus`, except right after a return (iOS fires both).
export function watchResume(doc, win, { onReturn, onFocus }) {
  let wasHidden = doc.visibilityState === "hidden";
  let returnedAt = -Infinity;
  doc.addEventListener("visibilitychange", () => {
    if (doc.visibilityState === "hidden") wasHidden = true;
    else if (wasHidden) {
      wasHidden = false;
      returnedAt = performance.now();
      onReturn();
    }
  });
  win.addEventListener("focus", () => {
    if (doc.visibilityState === "visible" && performance.now() - returnedAt > RESUME_GAP) onFocus();
  });
}

// A row fades out and folds up. Resolves when it is gone, at once when motion is off.
// The row ignores taps while it leaves; the rest of the screen stays live.
export function leave(node) {
  node.style.pointerEvents = "none";
  const height = node.offsetHeight;
  node.style.overflow = "hidden";
  const run = play(node, [
    { height: `${height}px`, opacity: 1 },
    { height: "0px", opacity: 0, paddingTop: "0px", paddingBottom: "0px", borderTopWidth: "0px" },
  ], { duration: T.leave, fill: "forwards" });
  return run ? run.finished.catch(() => {}) : Promise.resolve();
}

// A small spring bump to say "this changed".
export function pulse(node) {
  return play(node, [
    { transform: "scale(1)" },
    { transform: "scale(1.04)", offset: 0.4 },
    { transform: "scale(1)" },
  ], { duration: T.pulse });
}

// The tab underline slides to the tab that is now current. The tab bar is hidden on some
// screens (width 0); then the line only remembers the place and does not animate.
export function moveUnderline(line, target, animated = true) {
  const width = target.offsetWidth;
  if (!width) return;
  const from = line.style.transform;
  const to = `translateX(${target.offsetLeft}px)`;
  line.style.width = `${width}px`;
  line.style.transform = to;
  if (animated && from && from !== to) play(line, [{ transform: from }, { transform: to }], { duration: T.tab });
}
