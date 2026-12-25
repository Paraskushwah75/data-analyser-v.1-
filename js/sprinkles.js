(function () {
  "use strict";

  var namespace = window.MessyDataStudio = window.MessyDataStudio || {};

  var COLORS = Object.freeze(["#d4af37", "#f5d76e", "#ffd700"]);
  var MIN_PARTICLES = 6;
  var MAX_PARTICLES = 12;
  var THROTTLE_MS = 80;
  var CLEANUP_FALLBACK_MS = 750;
  var ACTIVE_PARTICLE_LIMIT = 120;

  var initialized = false;
  var layer = null;
  var reducedMotionQuery = null;
  var lastBurstAt = Number.NEGATIVE_INFINITY;
  var activeParticles = new Set();

  function prefersReducedMotion() {
    return Boolean(reducedMotionQuery && reducedMotionQuery.matches);
  }

  function randomBetween(min, max) {
    return min + (Math.random() * (max - min));
  }

  function randomInteger(min, max) {
    return Math.floor(randomBetween(min, max + 1));
  }

  function createParticle(x, y) {
    var size = randomBetween(3.4, 7.6);
    var angle = Math.random() * Math.PI * 2;
    var distance = randomBetween(26, 62);
    var dx = Math.cos(angle) * distance;
    var dy = (Math.sin(angle) * distance) - randomBetween(2, 10);
    var spin = randomBetween(-210, 210);
    var color = COLORS[Math.floor(Math.random() * COLORS.length)];

    var particle = document.createElement("span");
    particle.className = Math.random() < 0.32 ? "sprinkle sprinkle--diamond" : "sprinkle";
    particle.setAttribute("aria-hidden", "true");
    particle.style.left = (x - (size / 2)).toFixed(1) + "px";
    particle.style.top = (y - (size / 2)).toFixed(1) + "px";
    particle.style.setProperty("--size", size.toFixed(1) + "px");
    particle.style.setProperty("--dx", dx.toFixed(1) + "px");
    particle.style.setProperty("--dy", dy.toFixed(1) + "px");
    particle.style.setProperty("--spin", spin.toFixed(0) + "deg");
    particle.style.setProperty("--sprinkle-color", color);

    return particle;
  }

  function registerParticle(particle) {
    var cleanupTimer = 0;
    var cleaned = false;

    function cleanup() {
      if (cleaned) {
        return;
      }

      cleaned = true;
      window.clearTimeout(cleanupTimer);
      activeParticles.delete(particle);
      particle.remove();
    }

    activeParticles.add(particle);
    particle.addEventListener("animationend", cleanup, { once: true });
    particle.addEventListener("animationcancel", cleanup, { once: true });
    cleanupTimer = window.setTimeout(cleanup, CLEANUP_FALLBACK_MS);
  }

  function burst(x, y) {
    if (!layer || prefersReducedMotion()) {
      return;
    }

    var room = ACTIVE_PARTICLE_LIMIT - activeParticles.size;
    if (room <= 0) {
      return;
    }

    var count = Math.min(room, randomInteger(MIN_PARTICLES, MAX_PARTICLES));
    var fragment = document.createDocumentFragment();

    for (var index = 0; index < count; index += 1) {
      var particle = createParticle(x, y);
      registerParticle(particle);
      fragment.appendChild(particle);
    }

    layer.appendChild(fragment);
  }

  function handlePointerDown(event) {
    if (event.isPrimary === false) {
      return;
    }

    if (typeof event.button === "number" && event.button !== 0) {
      return;
    }

    if (prefersReducedMotion()) {
      return;
    }

    var now = performance.now();
    if (now - lastBurstAt < THROTTLE_MS) {
      return;
    }

    lastBurstAt = now;
    burst(event.clientX, event.clientY);
  }

  function init() {
    if (initialized) {
      return;
    }

    initialized = true;
    reducedMotionQuery = typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-reduced-motion: reduce)")
      : null;

    layer = document.getElementById("sprinkle-layer");
    if (!layer) {
      layer = document.createElement("div");
      layer.id = "sprinkle-layer";
      layer.className = "sprinkle-layer";
      layer.setAttribute("aria-hidden", "true");
      document.body.appendChild(layer);
    }

    document.addEventListener("pointerdown", handlePointerDown, { passive: true });
  }

  namespace.sprinkles = Object.freeze({
    init: init
  });
})();
