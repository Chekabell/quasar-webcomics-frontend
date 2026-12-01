<template>
  <div class="backdrop" aria-hidden="true">
    <div class="backdrop__wash" />
    <div class="backdrop__halftone" />
    <div class="backdrop__speed" />

    <svg
      class="backdrop__art"
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMid slice"
      focusable="false"
    >
      <defs>
        <pattern
          id="backdrop-dots"
          width="12"
          height="12"
          patternUnits="userSpaceOnUse"
        >
          <circle cx="2" cy="2" r="1.6" fill="currentColor" />
        </pattern>
        <clipPath id="backdrop-eye-clip">
          <path d="M-280 0C-190-160 190-160 280 0C190 160-190 160-280 0Z" />
        </clipPath>
      </defs>

      <!-- Панели комикса: полупрозрачные рамки, уходящие за край. -->
      <g class="backdrop__panels">
        <rect x="70" y="90" width="330" height="230" rx="6" />
        <rect x="1180" y="580" width="230" height="300" rx="6" />
        <rect x="880" y="-80" width="420" height="260" rx="6" />
      </g>

      <!-- Большой «манга-глаз» — главный акцент фона. -->
      <g class="backdrop__eye" transform="translate(1110 230) rotate(-11)">
        <path
          class="backdrop__eye-outline"
          d="M-280 0C-190-160 190-160 280 0C190 160-190 160-280 0Z"
        />
        <g clip-path="url(#backdrop-eye-clip)">
          <circle r="118" class="backdrop__iris" />
          <circle r="58" class="backdrop__pupil" />
          <circle r="24" class="backdrop__pupil-core" />
          <circle cx="-42" cy="-46" r="22" class="backdrop__highlight" />
          <circle cx="52" cy="58" r="9" class="backdrop__highlight" />
          <rect
            x="-300"
            y="-170"
            width="600"
            height="340"
            fill="url(#backdrop-dots)"
            class="backdrop__eye-dots"
          />
        </g>
        <path
          class="backdrop__lashes"
          d="M-268-36C-180-136 150-144 260-42M-282 32C-210 100-160 120-110 136"
        />
      </g>

      <!-- Абстрактный силуэт в прыжке. -->
      <g class="backdrop__figure" transform="translate(170 470) rotate(-7)">
        <path
          d="M88 4c25 0 44 19 44 44 0 14-6 26-15 34l38 104-28 11-27-65-7 79-26-2 1-86-46 52-21-16 63-81c-5-11-8-23-8-36C76 24 63 4 88 4Z"
        />
        <path d="M50 84 6 168l-24-11 42-91Z" />
        <path d="M125 79l56 75-21 18-57-61Z" />
      </g>

      <!-- Скоростные линии. -->
      <g class="backdrop__lines">
        <path d="M-40 780 620 120" />
        <path d="M120 900 780 240" />
        <path d="M-80 600 480 40" />
        <path d="M1320 900 900 480" />
        <path d="M1440 760 980 300" />
      </g>
    </svg>

    <div class="backdrop__grain" />
  </div>
</template>

<style scoped>
.backdrop {
  position: fixed;
  inset: 0;
  z-index: 0;
  overflow: hidden;
  pointer-events: none;
  background:
    radial-gradient(circle at 82% 16%, var(--accent-soft), transparent 34%),
    radial-gradient(circle at 12% 82%, var(--accent-soft), transparent 38%),
    linear-gradient(138deg, var(--bg) 0%, var(--bg-elevated) 58%, var(--bg) 100%);
}

.backdrop__wash {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(90deg, var(--paper-line) 1px, transparent 1px),
    linear-gradient(var(--paper-line) 1px, transparent 1px);
  background-size: 48px 48px;
  opacity: 0.55;
  mask-image: radial-gradient(circle at 50% 40%, #000 0%, transparent 78%);
}

.backdrop__halftone {
  position: absolute;
  top: -10%;
  right: -5%;
  width: min(760px, 70vw);
  height: min(760px, 70vw);
  background-image: radial-gradient(var(--halftone) 1.5px, transparent 1.6px);
  background-size: 15px 15px;
  opacity: 0.23;
  mask-image: radial-gradient(circle at 55% 45%, #000 0%, transparent 68%);
}

.backdrop__speed {
  position: absolute;
  right: -12%;
  bottom: -24%;
  width: 70vw;
  height: 60vh;
  background: repeating-linear-gradient(
    -32deg,
    transparent 0 26px,
    var(--backdrop-line) 26px 28px,
    transparent 28px 70px
  );
  opacity: 0.55;
  mask-image: linear-gradient(90deg, transparent, #000 45%, transparent);
}

.backdrop__art {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  color: var(--accent);
}

.backdrop__panels rect {
  fill: none;
  stroke: var(--border);
  stroke-width: 2;
  opacity: 0.45;
}

.backdrop__eye {
  color: var(--accent);
}

.backdrop__eye-outline {
  fill: var(--surface);
  stroke: var(--accent);
  stroke-width: 10;
  opacity: 0.9;
}

.backdrop__iris {
  fill: var(--accent);
  opacity: 0.88;
}

.backdrop__pupil {
  fill: var(--bg);
  opacity: 0.9;
}

.backdrop__pupil-core {
  fill: var(--text-strong);
  opacity: 0.92;
}

.backdrop__highlight {
  fill: var(--accent-contrast);
  opacity: 0.9;
}

.backdrop__eye-dots {
  color: var(--accent-strong);
  opacity: 0.5;
}

.backdrop__lashes {
  fill: none;
  stroke: var(--accent);
  stroke-width: 12;
  stroke-linecap: round;
  opacity: 0.8;
}

.backdrop__figure {
  fill: var(--accent);
  opacity: 0.32;
}

.backdrop__lines path {
  stroke: var(--backdrop-line);
  stroke-width: 3;
  opacity: 0.8;
}

.backdrop__grain {
  position: absolute;
  inset: 0;
  opacity: 0.16;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)' opacity='0.35'/%3E%3C/svg%3E");
  mix-blend-mode: overlay;
}

html[data-theme='light'] .backdrop__figure {
  opacity: 0.18;
}

html[data-theme='light'] .backdrop__eye {
  opacity: 0.55;
}

@media (max-width: 900px), (pointer: coarse) {
  .backdrop__figure,
  .backdrop__panels,
  .backdrop__speed,
  .backdrop__grain {
    display: none;
  }

  .backdrop__halftone {
    opacity: 0.14;
  }

  .backdrop__eye {
    opacity: 0.36;
  }

  .backdrop__eye,
  .backdrop__figure {
    animation: none;
  }
}

@media (prefers-reduced-motion: no-preference) {
  .backdrop__eye {
    animation: backdrop-drift 18s ease-in-out infinite alternate;
  }

  .backdrop__figure {
    animation: backdrop-drift 14s ease-in-out infinite alternate-reverse;
  }
}

@keyframes backdrop-drift {
  from {
    translate: 0 0;
  }
  to {
    translate: -10px 12px;
  }
}
</style>
