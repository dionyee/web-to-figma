/* Adapts Liquid Glass UI to the extension's existing capture and editing controllers. */
(() => {
  const rootId = "__figma_capture_toolbar__";
  // Shared by the panel and the nested component shadow roots.
  const glassPalette = `
    :host {
      --w2f-control-fill: #fafafd;
      --w2f-control-hover: #eef0f6;
      --w2f-control-edge: #dfe1e8;
      --w2f-control-text: #25262d;
      --w2f-field-fill: linear-gradient(180deg, #e5e7ef, #f8f9fc 85%);
    }
  `;
  function menuStyles(menu, option, highlighted, selected = '[aria-selected="true"]', container = menu) {
    return `
      ${container} {
        box-sizing: border-box;
        border: 1px solid #dedfe5 !important;
        border-radius: 12px !important;
        padding: 4px !important;
        background: #fcfcfe !important;
        box-shadow: 0 8px 20px #191b2924 !important;
      }
      ${menu} ${option} {
        position: relative;
        box-sizing: border-box;
        min-height: 32px;
        height: auto;
        padding: 6px 30px 6px 10px !important;
        border: 0 !important;
        border-radius: 7px !important;
        background: transparent !important;
        box-shadow: none !important;
        color: #292b34 !important;
        font: 500 13px/20px system-ui, sans-serif;
        text-align: left;
        white-space: normal;
      }
      ${menu} ${option}${highlighted} { background: #eff1f6 !important; }
      ${menu} ${option}${selected} {
        background: #eaf1ff !important;
        color: #1b4a9a !important;
        font-weight: 600;
      }
      ${menu} ${option}${selected}::after {
        content: "";
        position: absolute;
        right: 12px;
        top: 50%;
        width: 5px;
        height: 9px;
        border: solid currentColor;
        border-width: 0 2px 2px 0;
        transform: translateY(-60%) rotate(45deg);
      }
    `;
  }
  const surfaceStyles = `
    ${glassPalette}
    :host {
      color-scheme: light;
      font: 13px/1.5 system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif;
    }
    :where(button, input, select, textarea) { font: inherit; }
    [data-w2f-glass-control] { display: block; min-width: 0; }
    .panel .tools > [data-w2f-glass-control] { flex: 1; }
    #${rootId} .ie-mode > [data-w2f-glass-control] {
      flex: 1;
      min-width: 0;
      padding: 0;
      border: 0;
      background: transparent;
    }
    :where(button > svg, [role="tab"] > svg) { display: block; flex: none; }
    [hidden] { display: none !important; }

    #${rootId} {
      --bg: #fff;
      --bg-subtle: #f7f7f9;
      --muted: #eeeff2;
      --border: #dedfe4;
      --border-2: #c9cbd2;
      --fg: #19191c;
      --muted-fg: #53545c;
      --accent: #2274ed;
      --glass-blur: 20px;
      --glass-sat: 125%;
      --glass-fill: rgba(251,251,253,.96);
      --glass-fill-float: rgba(251,251,253,.98);
      --glass-fill-soft: rgba(255,255,255,.62);
      --glass-stroke: rgba(255,255,255,.94);
      --r: 20px;
      --r-sm: 12px;
      border-radius: 20px !important;
    }
    #${rootId}::before { border-radius: inherit; }
    #${rootId} > .bar {
      padding: 0 14px;
      height: 48px;
    }
    #${rootId} > .body { padding: 12px; gap: 10px; }
    /* Keep the oversized glass canvas out of the panel's scroll bounds. */
    #${rootId} .scope-actions, #${rootId} #figmaStatus {
      align-items: center;
      overflow: clip;
      overflow-clip-margin: 9px;
    }
    #${rootId} .width-input-wrap:has(> [data-w2f-glass-control]) { height: 34px; box-shadow: none; }
    #${rootId} :is(.dm-regen,.ft-regen,.ov-refresh,.ft-more) { flex: none; white-space: nowrap; min-height: 28px; }
    #${rootId} :is(.dm-meta,.ft-meta) { min-width: 0; overflow-wrap: anywhere; }
    #${rootId} .settings-version,
    #${rootId} :is(.ov-stat,.ov-two,.ov-font,.ov-ctext,.ov-rsw,.ov-tags) span,
    #${rootId} :is(.ov-note,.ov-legend,.ov-rm,.ov-sp-eye,.ov-cres em,.cl-caption small) {
      font-size: 12px;
      line-height: 18px;
    }
    #${rootId} .settings-version { color: var(--muted-fg); }
    #${rootId} .ft-hint-txt span { color: #d7d9e0; font-size: 12px; line-height: 18px; }
    #${rootId} .ft-card .ft-more { margin-left: 0; padding-inline: 12px; }
    #${rootId} .ft-card .ft-style-head { display: grid; grid-template-columns: minmax(0,1fr); padding: 10px 0; gap: 6px; }
    #${rootId} .ft-card .ft-style-toggle { width: 100%; padding: 2px 0; text-align: left; border-radius: 6px; }
    #${rootId} .ft-card .ft-style-main :is(b,span) { white-space: normal; overflow-wrap: anywhere; font-size: 12px; line-height: 18px; }
    #${rootId} .ft-card .ft-style-actions { gap: 8px; padding-left: 34px; }
    #${rootId} .ft-card .ft-style-actions button { height: 28px; font-size: 12px; padding-inline: 10px; }
    #${rootId} .ft-card .ft-style-info { padding: 10px; margin-bottom: 10px; font-size: 12px; line-height: 18px; background: var(--bg-subtle); border-radius: 10px; }
    #${rootId} .ft-card .ft-style-info i { color: var(--muted-fg); }
    :is(#${rootId}, .picker) .foot button[data-done],
    :is(#${rootId}, .panel) .toast-actions button.primary,
    #${rootId} .inspector-panel .ie-footer button[data-pick] {
      --w2f-surface: #282e3b;
      --w2f-rim: #282e3b;
      color: #fff;
    }
    #${rootId} .inspector-panel .ie-footer button[data-pick]:hover { --w2f-surface: #373e4f; }
    #${rootId} .inspector-panel :is(.ip-section dt,.ip-section dd,.ip-size,.ip-name,.ie-demo p,
        .ie-section .ie-caption,.ie-caption span,.ie-section h3>span,.ie-section h3>button,.ie-section .ie-hint,
        .ie-section .ie-snap-option,.ie-section .ie-field,.ie-section .ie-fig-field input,.ie-section .ie-fig-field em,
        .ie-section textarea,.ie-footer .ie-actions button,.ie-footer .ie-feedback,.ie-target button,.ie-target strong) {
      font-size: 12px; line-height: 18px;
    }
    #${rootId} .inspector-panel :is(.ie-section h3>span,.ie-section .ie-caption,.ie-section .ie-fig-field em,.ie-section .ie-hint) { color: var(--muted-fg); }
    #${rootId} .inspector-panel .ie-footer .ie-actions button { min-height: 28px; padding-inline: 3px; }
    #${rootId} .inspector-panel .ie-footer .ie-actions button:disabled { color: #626674; opacity: .75; }
    .picker[role=dialog] { max-height: calc(100vh - 16px); display: flex; flex-direction: column; }
    .picker > :is(.head,.foot) { flex: none; overflow: clip; overflow-clip-margin: 3px; }
    .picker > .w2f-surface-renderer { overflow: clip; }
    .picker > .body { min-height: 0; overflow-y: auto; overscroll-behavior: contain; }
    .picker .sliders { overflow: clip; overflow-clip-margin: 6px; }
    .picker .foot button { isolation: isolate; }
    .picker .fields { flex-wrap: wrap; }
    .picker .fields .values { min-width: 156px; }
    .picker .fields .value-cell input { padding-inline: 2px; }
    .picker .sv { height: clamp(72px, calc(100vh - 295px), 148px); }
    .picker .note, .picker .hex, .picker .value-cell span { font-size: 12px; color: #555b69; line-height: 18px; }
    .picker .fields select, .picker .value-cell input { font-size: 12px; height: 30px; }
    .picker .fields select { width: 68px; flex: none; }
    .picker .foot button { min-height: 30px; padding-inline: 12px; }
    @supports (appearance: base-select) {
      .picker .fields select, .picker .fields select::picker(select),
      #${rootId} .ie-text-nodes, #${rootId} .ie-text-nodes::picker(select) { appearance: base-select; }
      .picker .fields select::picker(select), #${rootId} .ie-text-nodes::picker(select) {
        min-width: 108px; max-height: min(240px,50vh); margin-block: 4px;
      }
      .picker .fields option::checkmark, #${rootId} .ie-text-nodes option::checkmark { display: none; }
      ${menuStyles(':is(.picker .fields,#'+rootId+' .ie-typography) select', 'option', ':is(:hover,:focus-visible)', ':checked', ':is(.picker .fields,#'+rootId+' .ie-typography) select::picker(select)')}
    }
    #${rootId} .width-settings { grid-template-columns: minmax(0,1fr); }
    #${rootId} #figmaModeHint.scan-result :is(strong,span) { font-size: 12px; line-height: 18px; }
    #${rootId} .hint.error { color: #ac241a; }
    @media (max-width: 390px) {
      #${rootId} .width-settings { min-width: 0; }
      #${rootId} .custom-width { min-width: 0; flex-wrap: wrap; gap: 6px; }
      #${rootId} #figmaModeHint.scan-result { grid-template-columns: minmax(0,1fr); }
      #${rootId} #figmaModeHint.scan-result button { grid-row: 3; height: 28px; }
      #${rootId} .custom-width .width-input-wrap { width: 100%; }
      #${rootId} .settings-panel .concurrency-select { width: 72px; }
      #${rootId} .settings-panel .row { gap: 6px; }
      #${rootId} .cl-panel .cl-tools, #${rootId} .design-panel .dm-head,
      .panel .tools { flex-wrap: wrap; justify-content: flex-end; gap: 8px; }
      #${rootId} :is(.dm-head,.cl-tools) > [data-w2f-glass-control], .panel .tools > [data-w2f-glass-control] { flex: 1 0 100%; }
      #${rootId} .cl-tools .cl-picker { margin-left: 0; margin-right: auto; }
      #${rootId} .inspector-panel .ie-spacing-grid { grid-template-columns: minmax(0,1fr); }
      #${rootId} .inspector-panel .ie-fig-field { padding-inline: 5px; }
      #${rootId} .inspector-panel .ie-fig-field em { padding-left: 2px; }
      #${rootId} .inspector-panel .ie-footer .ie-actions { grid-template-columns: repeat(2,minmax(0,1fr)); }
      .panel .grid { grid-template-columns: repeat(2,minmax(0,1fr)); }
    }
    #${rootId} .feature-nav { gap: 6px; }
    #${rootId} .feature-nav button {
      --w2f-nav-fill: var(--w2f-control-fill);
      --w2f-nav-border: #dfe2ea;
      --w2f-nav-icon: #4c5261;
      isolation: isolate;
      border-radius: 50% !important;
      display: grid !important;
      place-items: center;
      box-shadow: none !important;
      animation: none !important;
      transition: none;
    }
    #${rootId} .feature-nav button,
    #${rootId} .feature-nav button:is(:hover,[aria-current="page"]) {
      background: var(--w2f-nav-fill) !important;
      border-color: var(--w2f-nav-border) !important;
      color: var(--w2f-nav-icon) !important;
    }
    #${rootId} .feature-nav button:not([aria-current="page"]):hover:not(:disabled) {
      --w2f-nav-fill: var(--w2f-control-hover);
      --w2f-nav-border: #c6cfe0;
      --w2f-nav-icon: #232b3b;
    }
    #${rootId} .feature-nav button[aria-current="page"] {
      --w2f-nav-fill: #282e3b;
      --w2f-nav-border: #282e3b;
      --w2f-nav-icon: #fff;
    }
    #${rootId} .feature-nav button[aria-current="page"]:hover:not(:disabled) {
      --w2f-nav-fill: #373e4f;
      --w2f-nav-border: #373e4f;
    }
    #${rootId} .feature-nav button > .w2f-surface-renderer {
      --w2f-surface: var(--w2f-nav-fill);
      --w2f-rim: var(--w2f-nav-border);
    }
    #${rootId} .feature-nav button:has(> .w2f-surface-renderer[data-glass-ready]) {
      background: transparent !important;
      border-color: transparent !important;
    }
    #${rootId} .feature-nav button:focus-visible {
      outline: 2px solid #3283fb !important;
      outline-offset: -2px;
    }
    #${rootId} .feature-nav button:is(:hover,:active) { transform: none; }
    #${rootId} .feature-nav button > svg { position: static; inset: auto; margin: auto; }
    #${rootId} .close > svg,
    #${rootId} .select-trigger > svg,
    #${rootId} .element-action > svg { position: static; inset: auto; }
    #${rootId} :is(.width-input-wrap,.cl-tools,.ip-tools,.ie-field) { min-width: 0; }

    :is(#${rootId}, .panel, .picker) [data-w2f-glass-surface] {
      --w2f-surface: var(--w2f-control-fill);
      --w2f-rim: rgba(26,29,47,.12);
      --w2f-round: 999px;
      isolation: isolate;
      border-radius: var(--w2f-round) !important;
      border-color: var(--w2f-rim) !important;
      background: var(--w2f-surface) !important;
    }
    :is(#${rootId}, .panel, .picker) [data-w2f-glass-surface]:not([data-w2f-glass-surface="card"]):has(> [data-glass-ready]) {
      background: transparent !important;
      border-color: transparent !important;
      box-shadow: none !important;
      backdrop-filter: none !important;
    }
    :is(#${rootId}, .panel, .picker) [data-w2f-glass-surface="card"] {
      --w2f-surface: #fcfcfe;
      --w2f-round: 16px;
    }
    :is(#${rootId}, .panel, .picker) [data-w2f-glass-surface="popup"] {
      --w2f-surface: #fafafd;
      --w2f-round: 16px;
    }
    :is(#${rootId}, .panel, .picker) [data-w2f-glass-surface="track"] {
      --w2f-surface: #eeeff3;
      box-shadow: none !important;
    }
    :is(#${rootId}, .panel, .picker) button[data-w2f-glass-surface]:hover:not(:disabled) {
      --w2f-surface: var(--w2f-control-hover);
    }
    :is(#${rootId}, .panel, .picker) button[data-w2f-glass-surface]:is([aria-current="page"],[aria-pressed="true"],[aria-selected="true"]) {
      --w2f-surface: #292b35;
      --w2f-rim: #343744;
      color: #fff !important;
    }
    :is(#${rootId}, .panel, .picker) button[data-w2f-glass-surface]:is([aria-current="page"],[aria-pressed="true"],[aria-selected="true"]):hover {
      --w2f-surface: #383c49;
    }
    :is(#${rootId}, .panel, .picker) :is(button,input,select,textarea):focus-visible {
      outline: 2px solid #3283fb !important;
      outline-offset: 2px;
    }
    :is(#${rootId}, .panel, .picker) :is(input:not([type=hidden],[type=checkbox],[type=range],[type=color],[type=radio],.ie-fig-field input),textarea,select) {
      border-radius: 12px !important;
      border-color: rgba(29,36,59,.16) !important;
      background: var(--w2f-field-fill) var(--w2f-control-fill) !important;
      min-width: 0;
    }
    :is(#${rootId}, .panel, .picker) input:is([type=checkbox],[type=range]) { accent-color: #2274ed; }
    .w2f-surface-renderer {
      position: absolute !important;
      inset: 0;
      display: block;
      border: 1px solid var(--w2f-rim);
      border-radius: inherit;
      background-color: var(--w2f-surface);
      pointer-events: none;
      z-index: -1;
      isolation: isolate;
    }
    .w2f-card-fill {
      position: absolute;
      inset: 0;
      border-radius: inherit !important;
      background: #fff;
      opacity: .66;
    }
    .w2f-card-fill > span { box-shadow: none !important; }
    :is(.panel,.picker)[data-w2f-glass-surface="card"] { border-radius: 20px; }
    [data-w2f-glass-surface="card"] > .w2f-surface-renderer {
      border-color: transparent;
      background: transparent;
    }
    .w2f-surface-renderer[data-glass-ready] {
      border-color: transparent;
      background-color: transparent;
    }
    [data-w2f-glass-relative] { position: relative; }
    [data-w2f-glass-original] { display: none !important; }
    #${rootId} [data-w2f-glass-control] { display: block; min-width: 0; }
    #${rootId} .settings-panel > .w2f-surface-renderer { overflow: clip; }
    #${rootId} .settings-panel [data-w2f-glass-switch] { flex: none; }
    #${rootId} .select-shell [data-w2f-glass-control] { width: 100%; }
    #${rootId} .width-input-wrap:has(> [data-w2f-glass-control]) {
      padding: 0;
      border: 0;
      background: transparent;
    }
    #${rootId} .width-input-wrap > [data-w2f-glass-control] { width: 100%; }
    #${rootId} .width-input-wrap:has(> input[data-w2f-glass-original]) > span { display: none !important; }
    #${rootId} .refresh-wrap [data-w2f-glass-control] { display: inline-block; }
    #${rootId} :is(.dm-tabs,.cl-tools [role="tablist"]) { padding: 4px; gap: 3px; }
    #${rootId} :is(.dm-tab,.cl-tools [role="tablist"] button) { padding-inline: 10px; }
    #${rootId} .cl-picker > [data-w2f-glass-control] { width: 96px; }
    #${rootId} .ft-hint .ft-dismiss {
      align-self: flex-start;
      min-height: 26px;
      margin: 4px 0 0;
      padding: 2px 9px;
      border: 1px solid #737580;
      border-radius: 8px;
      background: #36373e;
      color: #fff;
      font: 600 12px/18px var(--font);
      box-shadow: none;
    }
    #${rootId} .ft-hint .ft-dismiss:hover { background: #484a54; }
    ${menuStyles(`#${rootId} :is(.select-content,.cl-picker-menu)`, '[role="option"]', ':is(:hover,:focus-visible)')}
  `;
  const controlStyles = `
    ${glassPalette}
    :host { display: block; min-width: 0; color-scheme: light; font: inherit; }
    button, input { font-family: inherit; }
    :where(button) { box-sizing: border-box; margin: 0; }
    :where(button:not([data-glass-host],[role=switch])) { border: 0; background: none; }
    :where(button > svg) { position: static; display: block; flex: none; }
    .w2f-glass-button, .w2f-glass-input, .w2f-glass-select > button {
      box-sizing: border-box;
      border: 1px solid var(--w2f-control-edge);
      background: var(--w2f-control-fill);
      color: var(--w2f-control-text);
    }
    :is(.w2f-glass-button,.w2f-glass-select > button):hover:not(:disabled),
    .w2f-glass-input:hover:not(:has(input:disabled)) { background-color: var(--w2f-control-hover); }
    .w2f-glass-button {
      height: 36px;
      width: 100%;
      padding: 0 12px;
      font-size: 13px;
    }
    .w2f-glass-button:disabled, .w2f-glass-select button:disabled,
    .w2f-glass-input:has(input:disabled) { opacity: .74 !important; }
    .w2f-glass-button.w2f-element-action { gap: 6px; }
    .w2f-glass-button.w2f-element-action svg { width: 16px; height: 16px; }
    .w2f-glass-button.w2f-scan { height: 30px; min-width: 96px; }
    .w2f-scan [data-glass-letter] { animation: none !important; filter: none !important; }
    .w2f-glass-tabs {
      display: flex;
      width: 100%;
      box-sizing: border-box;
      gap: 3px;
      padding: 4px;
      /* The track contains the lens canvas, including its oversized margins. */
      overflow: clip;
      overflow-clip-margin: 4px;
      background-color: #e6e8ef;
      background-image: linear-gradient(180deg, #c9cdd957, #ffffff38 60%, #ffffff85);
      box-shadow: inset 0 1px 3px #22294420, inset 0 -1px 1px #fff, 0 0 0 1px #28335a12;
    }
    .w2f-glass-tabs [role=radio] {
      flex: 1 1 0;
      min-width: 0;
      height: 28px;
      padding: 0 10px;
      color: #4b5261;
      font: 500 12px/18px system-ui, sans-serif;
    }
    :host([data-w2f-glass-control="width"]) .w2f-glass-tabs [role=radio] { padding-inline: 2px; white-space: nowrap; }
    .w2f-glass-tabs [role=radio][aria-checked="true"] { color: #141a29; font-weight: 600; }
    .w2f-glass-tabs:not([data-glass-moving]) [role=radio][aria-checked="false"]:hover {
      color: #242936;
      background-color: #ffffff59;
    }
    .w2f-glass-tabs [role=radio]:focus-visible { outline: 2px solid #2863d4; outline-offset: 1px; }
    .w2f-glass-tabs [data-glass-highlight] {
      pointer-events: none;
      background-color: #fbfcff;
      background-image: linear-gradient(170deg, #ffffffed, #e5e7f199 52%, #ffffffcc);
      box-shadow: inset 0 0 0 1px #fffffff2, inset 0 2px 4px #fff,
        inset 0 -2px 4px #a4aac644, 0 1px 3px #252b4933;
    }
    /* Hand off the resting highlight only after GlassLens paints its first frame. */
    .w2f-glass-tabs[data-glass-moving] [data-glass-highlight] { opacity: 0; }
    .w2f-glass-tabs[data-glass-traveling] [role=radio] { color: #373e50; }
    @media (prefers-reduced-motion: reduce) {
      .w2f-glass-tabs [role=radio] { transition: none; }
    }
    .w2f-glass-tabs.w2f-compact-tabs { width: max-content; max-width: 100%; }
    .w2f-compact-tabs [role=radio] { flex: 0 0 auto; padding-inline: 11px; }
    @media (max-width: 420px) {
      .w2f-glass-tabs [role=radio] { padding-inline: 3px; }
      .w2f-glass-tabs.w2f-compact-tabs { width: 100%; }
      .w2f-compact-tabs [role=radio] { flex: 1; padding-inline: 6px; }
      .w2f-glass-button { gap: 4px; padding-inline: 6px; }
    }
    .w2f-glass-input {
      width: 100%;
      height: 34px;
    }
    .w2f-glass-input > input {
      min-width: 0;
      appearance: none;
      border: 0;
      padding: 0;
      background: transparent;
      color: inherit;
      outline: none !important;
    }
    .w2f-glass-input > input::placeholder { color: #5b6170; opacity: 1; }
    .w2f-glass-input:has([aria-invalid="true"]) { border-color: #b42318; outline-color: #b42318; }
    .w2f-glass-input:focus-within { outline: 2px solid #3283fb; outline-offset: 2px; }
    .w2f-glass-select { width: 100%; gap: 0; }
    .w2f-glass-select > :first-child:not(button) {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
    }
    .w2f-glass-select > button {
      /* The popup renderer has a stronger white highlight than GlassButton. */
      background-color: color-mix(in srgb, var(--w2f-control-fill) 50%, var(--w2f-control-edge));
      height: 36px;
      gap: 6px;
      padding-inline: 12px;
      font-size: 13px;
    }
    .w2f-glass-select > button[data-glass-off] { background-color: var(--w2f-control-fill); }
    .w2f-glass-select > button > :not(canvas,svg) { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    @media (max-width: 390px) {
      .w2f-glass-select > button { padding-inline: 8px; font-size: 12px; gap: 3px; }
    }
    .w2f-format-select > button { height: 30px; padding-inline: 9px; }
    /* GlassPopup's canvas owns the entire animated surface, including the
       bridge to the trigger. Only its non-WebGL fallback needs a CSS plate. */
    [data-glass-popup] {
      z-index: 2147483647;
      font-size: 13px;
      padding: 4px;
      border-radius: 12px;
      color: var(--w2f-control-text);
    }
    [data-glass-popup]:not([data-glass-off]) {
      background: transparent;
      border: 0;
      box-shadow: none;
    }
    [data-glass-popup] > [data-glass-card-shadow] {
      box-shadow: 0 8px 20px #191b2924;
    }
    [data-glass-popup][data-glass-off] > [data-glass-card-shadow] {
      display: none;
    }
    /* Follow the SDK's reveal clock. Keep rows still until the lens reaches them. */
    [data-glass-popup]:not([data-glass-off]) [role=option] { translate: none; }
    [data-glass-popup][data-ending-style] [role=listbox] { opacity: 0; }
    [data-glass-popup] [role=listbox] {
      --glass-gap: .02;
      --glass-fade: .065;
      scrollbar-width: thin;
      max-height: clamp(40px, calc(50vh - 56px), 288px);
      overflow-y: auto;
      overscroll-behavior: contain;
      border-radius: 8px;
    }
    :host([data-w2f-glass-control="color-format"]) [data-glass-popup] { min-width: 126px; }
    ${menuStyles('[data-glass-popup]', '[role="option"]', ':is(:hover,[data-highlighted])', '[aria-selected="true"]', '[data-glass-popup][data-glass-off]')}
    [role=switch] {
      display: inline-grid;
      place-items: center;
      padding: 0;
      border: 0;
      background: #e7e8ee;
    }
    [role=switch][aria-checked=true] { background: #2274ed; }
    /* Switch uses a blank unsized canvas if WebGL initialization fails. */
    [role=switch]:has(> canvas:not([width]))::after {
      content: "";
      position: absolute;
      inset: 2px auto 2px 2px;
      width: 60%;
      border-radius: inherit;
      background: white;
      box-shadow: 0 1px 3px #161b3229;
      pointer-events: none;
    }
    [role=switch][aria-checked=true]:has(> canvas:not([width]))::after { left: auto; right: 2px; }
    :host([data-w2f-glass-switch]) label { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
    :is(button,input,[role=radio],[role=option]):focus-visible { outline: 2px solid #3283fb; outline-offset: 2px; }
    `;

  function stylesheet(css) {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(css);
    return sheet;
  }

  function mountControls(root, asset, signal, captureIcons) {
    const library = window.__w2fCaptureGlass;
    const {createElement: h, createRoot, flushSync} = library;
    // A constructable stylesheet can be shared by every shadow in this document.
    const baseSheet = stylesheet(library.css);
    const controlSheet = stylesheet(controlStyles);
    const surfaceSheet = stylesheet(surfaceStyles);
    const adapters = new Set();
    const q = selector => root.querySelector(selector);

    function bridge(original, getView, kind = "") {
      if (!original) return;
      const host = document.createElement("div");
      host.dataset.w2fGlassControl = kind;
      host.dataset.figmaCaptureIgnore = "1";
      const shadow = host.attachShadow({mode: "open"});
      shadow.adoptedStyleSheets = [baseSheet, controlSheet];
      let reactRoot;
      let active = true;
      let previous;
      function restore() {
        if (!active) return;
        active = false;
        adapters.delete(render);
        reactRoot?.unmount();
        host.remove();
        original.removeAttribute("data-w2f-glass-original");
      }
      function render() {
        const view = getView();
        if (!view || !active || previous === view.key) return;
        previous = view.key;
        host.inert = Boolean(view.inert);
        reactRoot.render(view.node);
      }
      try {
        original.before(host);
        reactRoot = createRoot(shadow, {onUncaughtError(error) {
          console.warn("Liquid Glass control:", error);
          queueMicrotask(restore);
        }});
        flushSync(render);
        // GlassPopup reads the trigger's own fill on its first paint. Sampling
        // the web page through the toolbar can otherwise turn the control dark.
        shadow.querySelector('.w2f-glass-select > button')?.setAttribute('data-glass-fill', '');
        if (!shadow.querySelector("button,input,[role]")) { restore(); return; }
        original.dataset.w2fGlassOriginal = "";
        adapters.add(render);
        signal.addEventListener("abort", restore, {once: true});
      } catch (error) {
        console.warn("Liquid Glass control:", error);
        restore();
      }
    }

    const pathIcon = (paths) => h("svg", {viewBox: "0 0 24 24", fill: "none", stroke: "currentColor",
      strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true},
      paths.map(d => h("path", {key: d, d})));

    function button(selector, label, paths, extraClass = "") {
      const original = q(selector);
      bridge(original, () => {
        const pending = original.getAttribute("aria-busy") === "true";
        const text = pending ? "扫描中…" : label;
        return {
          key: JSON.stringify([original.disabled, pending]),
          node: h(library.GlassButton, {
            material: "tinted", size: "sm", pull: false, disabled: original.disabled,
            className: "w2f-glass-button " + extraClass, onClick: () => original.click(),
            icon: pathIcon(paths), iconPosition: "start", "aria-label": text, "aria-busy": pending,
          }, text),
        };
      });
    }
    button("#figmaRefreshTarget", "扫描页面", ["M4 7V4h3", "M17 4h3v3", "M20 17v3h-3", "M7 20H4v-3", "M10 12h4"], "w2f-scan");
    button("#figmaSelectElement", "选择元素", captureIcons["mouse-pointer-click"], "w2f-element-action");

    function select(triggerSelector, menuSelector, label, kind = "") {
      const original = q(triggerSelector);
      const menu = q(menuSelector);
      bridge(original, () => {
        const items = [...menu.querySelectorAll("button[data-value]")];
        const options = items.map(item => ({value: item.dataset.value, label: item.textContent, disabled: item.disabled}));
        const value = items.find(item => item.getAttribute("aria-selected") === "true")?.dataset.value ?? null;
        return {
          key: JSON.stringify([options, value, original.disabled]),
          node: h(library.GlassSelect, {
            label, options, value, disabled: original.disabled,
            className: kind === "color-format" ? "w2f-glass-select w2f-format-select" : "w2f-glass-select",
            tempo: "quick",
            onValueChange: next => [...menu.querySelectorAll("button[data-value]")].find(item => item.dataset.value === next)?.click(),
          }),
        };
      }, kind);
    }
    select("#figmaCaptureTargetTrigger", "#figmaCaptureTargetContent", "采集范围");
    select("#figmaConcurrencyTrigger", "#figmaConcurrencyContent", "图片采集并发");
    select(".cl-picker-btn", ".cl-picker-menu", "颜色格式", "color-format");

    function tabs(group, label, dataKey, selectedAttribute, compact = false) {
      if (!group) return;
      const buttons = [...group.querySelectorAll("button")];
      if (buttons.length < 2) return;
      const values = buttons.map((button, index) => button.dataset[dataKey] ?? String(index));
      bridge(group, () => {
        const options = buttons.map((button, index) => ({value: values[index], label: button.textContent.trim()}));
        const index = buttons.findIndex(button => button.getAttribute(selectedAttribute) === "true");
        const value = values[index] ?? null;
        const inert = root.hasAttribute("data-capturing");
        return {
          key: JSON.stringify([value, inert, options]),
          inert,
          node: h(library.GlassTabs, {
            size: "sm", className: compact ? "w2f-glass-tabs w2f-compact-tabs" : "w2f-glass-tabs",
            "aria-label": label, options, value,
            onValueChange: option => buttons[values.indexOf(option)]?.click(),
          }),
        };
      }, dataKey === "width" ? "width" : "");
    }
    tabs(q(".width-presets"), "导出宽度", "width", "aria-pressed");
    tabs(q(".dm-tabs"), "设计文档类型", "tab", "aria-selected", true);
    tabs(q(".cl-tools [role=tablist]"), "颜色视图", "tab", "aria-selected", true);
    tabs(q(".ie-mode > [role=group]"), "检查与编辑模式", "ieMode", "aria-pressed");
    tabs(asset.shadowRoot.querySelector(".tabs"), "素材类型", "kind", "aria-selected");

    const custom = q("#figmaCustomWidth");
    bridge(custom, () => {
      const invalid = custom.getAttribute("aria-invalid") === "true";
      return {
        key: JSON.stringify([custom.value, custom.disabled, invalid]),
        node: h(library.GlassInput, {
          material: "tinted", size: "sm", className: "w2f-glass-input", inputMode: "numeric",
          optics: {shadow: .5, shadowSoftness: 1, shadowOffset: 1, shadowFlush: false,
            inner: 1, reflection: 1, caustic: 1, rim: 1, mirror: 1, saturation: 1, outlineAlpha: 0},
          placeholder: custom.placeholder, autoComplete: "off", end: "px", clearable: false,
          value: custom.value, disabled: custom.disabled,
          "aria-label": custom.getAttribute("aria-label"), "aria-invalid": invalid,
          onValueChange: value => {
            custom.value = value;
            custom.dispatchEvent(new Event("input", {bubbles: true}));
          },
        }),
      };
    });

    for (const id of ["#figmaSvgToggle", "#figmaProxyToggle"]) {
      const control = q(id);
      const label = control.getAttribute("aria-label");
      bridge(control.closest(".switch"), () => ({
        key: JSON.stringify([control.checked, control.disabled]),
        node: h(library.Switch, {
          checked: control.checked, size: "sm", disabled: control.disabled, label,
          onChange: checked => {
            control.checked = checked;
            control.dispatchEvent(new Event("change", {bubbles: true}));
            refresh();
          },
        }),
      }));
      const switchHost = control.closest(".switch").previousElementSibling;
      if (switchHost?.hasAttribute("data-w2f-glass-control")) switchHost.dataset.w2fGlassSwitch = "";
    }

    const surfaces = new Map();
    const trees = new Map();
    const additions = new Set();
    const changed = new Set();
    let prune = false, updateControls = false;
    const cardSelector = ".target-field,.width-settings,.settings-panel,.ov-card,.ft-card,.card,.panel[role=dialog],.picker";
    const popupSelector = ".settings-tooltip,.setting-help-tooltip,.refresh-tooltip,.ie-hover-tip,.toast";
    const trackSelector = ".width-presets,.dm-tabs,.ie-mode > [role=group],.tabs";
    const selector = ["button", cardSelector, popupSelector, trackSelector].join(",");
    const ownVisual = node => node instanceof Element && node.closest(".w2f-surface-renderer,[data-w2f-glass-control],[data-w2f-glass-capture]");
    let pending = 0;

    function styleSurface(surface, needsPosition) {
      const type = surface.matches(".feature-nav button") ? "navigation" :
        surface.matches(cardSelector) ? "card" : surface.matches(popupSelector) ? "popup" :
        surface.matches(trackSelector) ? "track" : "button";
      if (type !== "navigation") surface.dataset.w2fGlassSurface = type;
      if (needsPosition) surface.dataset.w2fGlassRelative = "";
      return type;
    }
    function disposeSurface(record) {
      record.reactRoot?.unmount();
      record.visual?.remove();
      record.reactRoot = null;
      record.visual = null;
    }
    function renderSurface(surface, record) {
      if (record.reactRoot || !surface.isConnected || record.type === "track") return;
      const visual = document.createElement("span");
      visual.className = "w2f-surface-renderer";
      visual.dataset.glassHost = "";
      visual.setAttribute("aria-hidden", "true");
      surface.prepend(visual);
      const reactive = createRoot(visual, {onUncaughtError: () => queueMicrotask(() => disposeSurface(record))});
      record.visual = visual;
      record.reactRoot = reactive;
      reactive.render(record.type === "card"
        ? h(library.GlassCard, {material: "tinted", className: "w2f-card-fill"})
        : h(library.GlassLayer, {
          material: "tinted", pull: false, swell: record.type === "button" || record.type === "navigation",
          trigger: record.type === "navigation" ? ".feature-nav button" : "[data-w2f-glass-surface]",
          optics: {shadow: .5, rim: .7, inner: .65},
        }));
    }

    const intersection = new IntersectionObserver(entries => {
      for (const {target, isIntersecting} of entries) {
        const record = surfaces.get(target);
        if (!record || record.visible === isIntersecting) continue;
        record.visible = isIntersecting;
        changed.add(target);
      }
      if (changed.size) schedule();
    });
    function observeChanges(records) {
      for (const {target, type, attributeName, addedNodes, removedNodes} of records) {
        if (ownVisual(target) || target.closest?.(".cl-list")) continue;
        if (type === "attributes") {
          if (attributeName === "aria-current") changed.add(target);
          else updateControls = true;
          continue;
        }
        if (target.closest?.("[data-w2f-glass-original],.select-content,.cl-picker-menu")) updateControls = true;
        for (const node of addedNodes) {
          if (node instanceof Element && !ownVisual(node)) additions.add(node);
        }
        for (const node of removedNodes) {
          if (!(node instanceof Element)) continue;
          // Buttons can replace their entire contents when giving copy feedback.
          if (node === surfaces.get(target)?.visual) changed.add(target);
          else if (!ownVisual(node)) prune = true;
        }
      }
      if (prune || additions.size || changed.size || updateControls) schedule();
    }
    function registerTree(tree) {
      if (!tree || trees.has(tree)) return;
      const observer = new MutationObserver(observeChanges);
      trees.set(tree, observer);
      tree.adoptedStyleSheets = [...tree.adoptedStyleSheets, baseSheet, surfaceSheet];
      observer.observe(tree, {childList: true, subtree: true, attributes: true,
        attributeFilter: ["aria-pressed", "aria-selected", "aria-current", "aria-busy", "disabled"]});
      additions.add(tree);
    }
    function refresh() {
      for (const render of adapters) render();
    }
    function registerSurfaces() {
      const candidates = new Set();
      for (const branch of additions) {
        if (!branch.isConnected || additions.has(branch.parentNode)) continue;
        if (branch.matches?.(selector)) candidates.add(branch);
        for (const surface of branch.querySelectorAll(selector)) candidates.add(surface);
      }
      additions.clear();
      // Read all positions together before touching any styles.
      const positions = new Map();
      for (const surface of candidates) {
        if (surfaces.has(surface) || ownVisual(surface) || surface.closest("[data-w2f-glass-original]")) continue;
        if (surface.matches("[data-hex],.ie-swatch,.cl-swatch,.cl-color,.cl-card,[data-ie-handle],.w2f-tick,.ft-dismiss,.ft-style-toggle,[role=option]")) continue;
        positions.set(surface, getComputedStyle(surface).position === "static");
      }
      for (const [surface, relative] of positions) {
        surfaces.set(surface, {type: styleSurface(surface, relative), visible: false});
        intersection.observe(surface);
      }
    }
    function reconcile() {
      pending = 0;
      if (prune) {
        prune = false;
        for (const [tree, observer] of trees) {
          if (tree.host.isConnected) continue;
          observer.disconnect();
          trees.delete(tree);
        }
        for (const [surface, record] of surfaces) {
          if (surface.isConnected) continue;
          intersection.unobserve(surface);
          disposeSurface(record);
          surfaces.delete(surface);
        }
      }
      if (additions.size) registerSurfaces();
      for (const surface of changed) {
        const record = surfaces.get(surface);
        if (!record) continue;
        if (record.visual && (!record.visible || record.visual.parentNode !== surface)) disposeSurface(record);
        if (!record.visible) continue;
        renderSurface(surface, record);
        if (record.type === "navigation") record.visual?.dispatchEvent(new Event("glass-measure"));
      }
      changed.clear();
      if (updateControls) { updateControls = false; refresh(); }
    }
    function schedule() {
      if (!pending && !signal.aborted) pending = requestAnimationFrame(reconcile);
    }
    registerTree(root.getRootNode());
    registerTree(asset.shadowRoot);
    reconcile();
    signal.addEventListener("abort", () => {
      cancelAnimationFrame(pending);
      for (const observer of trees.values()) observer.disconnect();
      additions.clear();
      changed.clear();
      intersection.disconnect();
      for (const record of surfaces.values()) disposeSurface(record);
      surfaces.clear();
      trees.clear();
    }, {once: true});
    function openSelect(trigger) {
      const host = trigger.previousElementSibling;
      const button = host?.shadowRoot?.querySelector(".w2f-glass-select button");
      if (!button) return false;
      button.focus({preventScroll: true});
      if (button.getAttribute("aria-expanded") !== "true") button.click();
      return true;
    }
    return {refresh, openSelect, addShadow(tree) { registerTree(tree); schedule(); }};
  }

  window.__w2fMountGlassControls = mountControls;
})();
