const STYLE_ID = 'sayyehban-tools-animations-style';

const ANIMATION_CSS = `
@keyframes sbClearSweep {
  0% {
    transform: translateX(-110%) skewX(-18deg);
    opacity: 0;
  }
  25% {
    opacity: 0.95;
  }
  100% {
    transform: translateX(140%) skewX(-18deg);
    opacity: 0;
  }
}

@keyframes sbClearTextFade {
  0% {
    opacity: 1;
    transform: translateY(0) scale(1);
    filter: blur(0);
  }
  65% {
    opacity: 0.15;
    transform: translateY(-6px) scale(0.96);
    filter: blur(3px);
  }
  100% {
    opacity: 1;
    transform: translateY(0) scale(1);
    filter: blur(0);
  }
}

@keyframes sbSaveGather {
  0% {
    transform: scale(1);
    box-shadow: 0 0 0 0 rgba(16, 185, 129, 0);
  }
  40% {
    transform: scale(0.965);
    box-shadow: 0 0 0 6px rgba(16, 185, 129, 0.25);
  }
  100% {
    transform: scale(1);
    box-shadow: 0 0 0 0 rgba(16, 185, 129, 0);
  }
}

@keyframes sbSaveFlyPill {
  0% {
    opacity: 0;
    transform: translateY(-18px) scale(0.75);
  }
  25% {
    opacity: 1;
    transform: translateY(0) scale(1.04);
  }
  75% {
    opacity: 1;
    transform: translateY(16px) scale(0.92);
  }
  100% {
    opacity: 0;
    transform: translateY(34px) scale(0.55);
  }
}

@keyframes sbRowLand {
  0% {
    opacity: 0;
    transform: translateY(-18px) scale(0.97);
    background-color: rgba(16, 185, 129, 0.26);
  }
  55% {
    opacity: 1;
    transform: translateY(2px) scale(1.006);
    background-color: rgba(16, 185, 129, 0.16);
  }
  100% {
    opacity: 1;
    transform: translateY(0) scale(1);
    background-color: transparent;
  }
}

@keyframes sbRowLift {
  0% {
    transform: translateY(0) scale(1);
  }
  100% {
    transform: translateY(-3px) scale(1.005);
  }
}

@keyframes sbStrikeDraw {
  0% {
    transform: scaleX(0);
  }
  100% {
    transform: scaleX(1);
  }
}

@keyframes sbOldValueFade {
  0% {
    opacity: 1;
    transform: translateY(0);
  }
  100% {
    opacity: 0.45;
    transform: translateY(-1px);
  }
}

@keyframes sbNewValuePop {
  0% {
    opacity: 0;
    transform: translateY(8px) scale(0.92);
    background-color: rgba(56, 189, 248, 0.24);
  }
  65% {
    opacity: 1;
    transform: translateY(-1px) scale(1.03);
    background-color: rgba(56, 189, 248, 0.14);
  }
  100% {
    opacity: 1;
    transform: translateY(0) scale(1);
    background-color: transparent;
  }
}

@keyframes sbDustCollapse {
  0% {
    max-height: 180px;
    opacity: 1;
  }
  72% {
    max-height: 110px;
    opacity: 0.92;
  }
  100% {
    max-height: 0px;
    opacity: 0;
    margin: 0;
    padding-top: 0;
    padding-bottom: 0;
  }
}

@keyframes sbDustContentFade {
  0% {
    opacity: 1;
    filter: blur(0px);
    transform: scale(1);
  }
  55% {
    opacity: 0.35;
    filter: blur(1.5px);
    transform: scale(0.99);
  }
  100% {
    opacity: 0;
    filter: blur(4px);
    transform: scale(0.96);
  }
}

@keyframes sbMagicQuillFloat {
  0%, 100% {
    transform: translateY(0px) rotate(-14deg) scale(1);
  }
  50% {
    transform: translateY(-2.5px) rotate(-8deg) scale(1.06);
  }
}

@keyframes sbMagicSparkle {
  0% {
    opacity: 1;
    transform: translate(0, 0) scale(1);
  }
  100% {
    opacity: 0;
    transform: translate(var(--sb-sx, -6px), var(--sb-sy, -10px)) scale(0.2);
  }
}

.sb-clear-field-wrap {
  position: relative;
  overflow: hidden;
  border-radius: 10px;
}

.sb-clear-field-wrap.sb-clearing .sb-clear-sweep {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 4;
  background: linear-gradient(
    90deg,
    transparent 0%,
    rgba(56, 189, 248, 0.18) 35%,
    rgba(255, 255, 255, 0.65) 50%,
    rgba(99, 102, 241, 0.22) 65%,
    transparent 100%
  );
  animation: sbClearSweep 520ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
}

.sb-clear-field-wrap.sb-clearing > *:not(.sb-clear-sweep) {
  animation: sbClearTextFade 480ms ease forwards;
}

.sb-save-gather {
  animation: sbSaveGather 560ms cubic-bezier(0.22, 1, 0.36, 1);
}

.sb-save-fly-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 14px;
  border-radius: 999px;
  font-size: 0.82rem;
  font-weight: 700;
  color: #ffffff;
  background: linear-gradient(135deg, #10b981 0%, #0ea5e9 100%);
  box-shadow: 0 10px 26px rgba(16, 185, 129, 0.38);
  animation: sbSaveFlyPill 680ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
  pointer-events: none;
}

.sb-row-land {
  animation: sbRowLand 950ms cubic-bezier(0.22, 1, 0.36, 1);
}

.sb-row-lift {
  position: relative;
  z-index: 2;
  background-color: rgba(99, 102, 241, 0.1) !important;
  box-shadow: 0 8px 24px rgba(99, 102, 241, 0.2);
  transform: translateY(-3px) scale(1.005);
  transition: transform 240ms ease, box-shadow 240ms ease, background-color 240ms ease;
}

.sb-strike-replace {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.sb-strike-old {
  position: relative;
  display: inline-block;
  color: #ef4444;
  animation: sbOldValueFade 320ms ease forwards;
}

.sb-strike-old::after {
  content: '';
  position: absolute;
  left: -2px;
  right: -2px;
  top: 52%;
  height: 2px;
  background: linear-gradient(90deg, #ef4444, #f97316);
  transform-origin: left center;
  animation: sbStrikeDraw 360ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
}

[dir='rtl'] .sb-strike-old::after {
  transform-origin: right center;
}

.sb-strike-new {
  display: inline-block;
  padding: 1px 6px;
  border-radius: 6px;
  font-weight: 700;
  animation: sbNewValuePop 620ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
}

.sb-dust-container {
  position: relative;
  overflow: hidden;
  border-radius: 10px;
  min-height: 54px;
  animation: sbDustCollapse 880ms cubic-bezier(0.4, 0, 0.2, 1) forwards;
}

.sb-dust-content-fade {
  animation: sbDustContentFade 420ms ease-out forwards;
}

.sb-dust-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 3;
}

.sb-magic-quill {
  display: inline-flex;
  align-items: center;
  vertical-align: middle;
  margin-inline-start: 3px;
  position: relative;
  pointer-events: none;
  animation: sbMagicQuillFloat 340ms ease-in-out infinite;
  filter: drop-shadow(0 0 6px rgba(245, 158, 11, 0.72));
}
`;

export function ensureSayyehBanAnimations(): void {
  if (typeof document === 'undefined') return;
  if (document.getElementById(STYLE_ID)) return;
  const styleEl = document.createElement('style');
  styleEl.id = STYLE_ID;
  styleEl.textContent = ANIMATION_CSS;
  document.head.appendChild(styleEl);
}
