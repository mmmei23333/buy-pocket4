/**
 * Scoped CSS injection via GM_addStyle for the snipe panel.
 * All selectors scoped under #taobao-snipe-panel.
 */

declare function GM_addStyle(css: string): void;

export function injectStyles(): void {
  const css = `
#taobao-snipe-panel,
#taobao-snipe-panel * {
  box-sizing: border-box;
}

#taobao-snipe-panel {
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
  font-size: 14px;
  line-height: 1.5;
}

[data-countdown-digits][data-stage="normal"] {
  color: #ffffff;
}
[data-countdown-digits][data-stage="warning"] {
  color: #ffa502;
  transition: color 0.5s;
}
[data-countdown-digits][data-stage="critical"] {
  color: #ff4757;
  animation: countdownPulse 0.5s ease-in-out infinite;
}

[data-status="FIRST_INSTALL"] { background-color: #666; }
[data-status="IDLE"] { background-color: #666; }
[data-status="CONFIGURING"] { background-color: #ffa502; }
[data-status="ARMED"] { background-color: #2ed573; }
[data-status="PRE_FLIGHT"] { background-color: #ffa502; }
[data-status="SNIPING"] { background-color: #00d4ff; }
[data-status="SUCCESS"] { background-color: #2ed573; }
[data-status="FAILED"] { background-color: #ff4757; }
[data-status="STOPPED"] { background-color: #666; }

@keyframes countdownPulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.6; }
}

@keyframes zeroFlash {
  0% { box-shadow: 0 0 0 rgba(0,212,255,0); }
  30% { box-shadow: 0 0 80px rgba(0,212,255,0.8), 0 0 20px rgba(255,255,255,0.6); }
  100% { box-shadow: 0 0 20px rgba(0,212,255,0.3), 0 8px 32px rgba(0,0,0,0.4); }
}

@keyframes panelSlideIn {
  from { opacity: 0; transform: translateY(12px); }
  to { opacity: 1; transform: translateY(0); }
}

@keyframes checkFadeIn {
  from { opacity: 0; border-left-width: 0; }
  to { opacity: 1; border-left-width: 3px; }
}

@media (prefers-reduced-motion: reduce) {
  [data-countdown-digits][data-stage="critical"] { animation: none; }
  #taobao-snipe-panel { transition: none; }
}
`;

  GM_addStyle(css);
}
