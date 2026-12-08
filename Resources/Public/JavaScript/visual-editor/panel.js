import Client from "@typo3/backend/storage/client.js";
import { setAttributes } from "@yoast/yoast-seo-for-typo3/helpers/attributes.js";
import { getResult } from "@yoast/yoast-seo-for-typo3/helpers/results.js";
import store from "@yoast/yoast-seo-for-typo3/store.js";
import YoastConfiguration from "@yoast/yoast-seo-for-typo3/yoast-configuration.js";
export const TOGGLE_SELECTOR = "[data-yoast-visual-editor-toggle]";
const PANEL_STATE_KEY = "yoast-seo-visual-editor-panel";
const WIDTH_KEY = "yoast-seo-visual-editor.width";
const WIDTH_PROPERTY = "--yoast-visual-editor-width";
const DEFAULT_WIDTH = 400;
const MIN_WIDTH = 320;
const MAX_WIDTH_RATIO = 0.6;
const KEYBOARD_STEP = 16;
const TAB_ID_PREFIX = "yoast-visual-editor-tab-";
const label = (key) => TYPO3.lang?.["yoast-seo-visual-editor." + key] ?? key;
const escape = (value) => value.replace(/[&<>"]/g, (character) => `&#${character.charCodeAt(0)};`);
const scoreIcon = (type) => `<yoast-status-icon class="yoast-seo-score-bar--analysis yoast-seo-page" result-type="${type}" text="true"></yoast-status-icon>`;
const resultCard = (type) => `<div class="card mb-3" data-yoast-card="${type}">
  <div class="card-header"><h3 class="card-title m-0">${label(type)}</h3></div>
  <div class="card-body"><yoast-analysis-result result-type="${type}" marks-button-status="enabled"></yoast-analysis-result></div>
</div>`;
const previewPane = () => `<div class="yoast-seo-snippet-preview mb-3">
  <yoast-snippet-preview title="" description=""></yoast-snippet-preview>
</div>
<div class="mb-3">
  <div class="form-label">${label("titleWidth")}</div>
  <yoast-title-progress-bar></yoast-title-progress-bar>
</div>
<div class="mb-3">
  <div class="form-label">${label("descriptionLength")}</div>
  <yoast-description-progress-bar></yoast-description-progress-bar>
</div>
<div data-yoast-edit-link></div>`;
// Same markup as the yoast_seo Insights form element
const insightsPane = () => `<div class="yoastSeo-insights">
  <yoast-insights></yoast-insights>
  <div class="yoast-insights-row"><yoast-flesch-reading-score></yoast-flesch-reading-score></div>
  <div class="yoast-insights-row"><yoast-reading-time></yoast-reading-time><yoast-word-count></yoast-word-count></div>
</div>`;
const analysisTypes = () => ["seo", "readability"].concat(YoastConfiguration.isInclusiveLanguageEnabled() ? ["inclusiveLanguage"] : []);
const TABS = {
    analysis: () => analysisTypes().map(resultCard).join(""),
    preview: previewPane,
    insights: insightsPane,
};
// data-bs-* for v13; data-typo3-tab for v14, whose tab.js only migrates tabs present on DOM ready
const tabItem = (name, active) => `<li class="nav-item" role="presentation">
  <button type="button" class="nav-link${active ? " active" : ""}" role="tab" data-bs-toggle="tab"
    data-bs-target="#${TAB_ID_PREFIX}${name}" data-typo3-tab="#${TAB_ID_PREFIX}${name}" aria-controls="${TAB_ID_PREFIX}${name}"
    aria-selected="${active}" data-yoast-tab="${name}">${label(name)}</button>
</li>`;
const tabPane = (name, active) => `<div class="tab-pane${active ? " active" : ""}" role="tabpanel" id="${TAB_ID_PREFIX}${name}">${TABS[name]()}</div>`;
/**
 * The Yoast SEO panel next to the editor iframe, toggled by the doc header button.
 * Reads the stored configuration, so create it after yoastPlugin.initialize().
 */
export default class Panel {
    constructor(iframe) {
        this.iframe = iframe;
        this.element = this.render();
        this.handle = this.element.querySelector(".yoast-visual-editor-resize");
        this.hideEmptyInclusiveLanguage();
        this.showLoadingWithoutAnalysis();
        this.updateProgressBars();
        this.initializeResize();
        this.applyWidth(Number(Client.get(WIDTH_KEY)) || DEFAULT_WIDTH);
        this.applyAvailability();
        this.setOpen(this.readState() === "open");
        // Delegated, because the visual editor replaces the doc header on navigation
        document.addEventListener("click", (event) => {
            if (event.target.closest?.(TOGGLE_SELECTOR)) {
                this.setOpen(this.element.hidden);
            }
        });
        // Dispatched by both the v13 (Bootstrap) and the v14 tab module
        this.element.addEventListener("shown.bs.tab", (event) => {
            if (event.target.dataset["yoastTab"] !== "analysis") {
                this.switchOffMarks();
            }
        });
    }
    render() {
        const names = Object.keys(TABS);
        const panel = document.createElement("aside");
        panel.className = "yoast-seo yoast-visual-editor-panel";
        panel.innerHTML = `<div class="yoast-visual-editor-resize" role="separator" aria-orientation="vertical"
  tabindex="0" aria-label="${label("resize")}" aria-valuemin="${MIN_WIDTH}"></div>
<div class="yoast-visual-editor-panel-body">
  <div class="yoast-seo-score-bar mb-3">${analysisTypes().map(scoreIcon).join("")}</div>
  <div class="tab-wrapper">
    <ul class="nav nav-tabs" role="tablist">${names.map((name, i) => tabItem(name, i === 0)).join("")}</ul>
    <div class="tab-content">${names.map((name, i) => tabPane(name, i === 0)).join("")}</div>
  </div>
</div>`;
        document.body.append(panel);
        return panel;
    }
    hideEmptyInclusiveLanguage() {
        const card = this.element.querySelector('[data-yoast-card="inclusiveLanguage"]');
        if (!card)
            return;
        card.hidden = true;
        store.subscribe((state) => {
            card.hidden = !(state.analysis && getResult(state.analysis, "inclusiveLanguage", null)?.results.some((item) => item.text));
        });
    }
    // The components render their loading state without results, e.g. after navigating to another page
    showLoadingWithoutAnalysis() {
        store.subscribe((state) => {
            if (state.analysis)
                return;
            this.element
                .querySelectorAll("yoast-analysis-result")
                // r2wc ignores a removed attribute
                .forEach((element) => element.setAttribute("analysis", "null"));
            this.element
                .querySelectorAll("yoast-status-icon")
                .forEach((element) => element.setAttribute("analysis-done", "false"));
        });
    }
    // yoast_seo feeds these from the FormEngine fields, which the visual editor does not have
    updateProgressBars() {
        const title = this.element.querySelector("yoast-title-progress-bar");
        const description = this.element.querySelector("yoast-description-progress-bar");
        store.subscribe((state) => {
            setAttributes(title, { title: state.content?.title ?? "" });
            setAttributes(description, { description: state.content?.metadata.description ?? "" });
        });
    }
    /**
     * Re-applies the state to a doc header the visual editor swapped in; hidden
     * when the new page has no toggle, i.e. no Yoast SEO
     */
    sync() {
        const available = document.querySelector(TOGGLE_SELECTOR) !== null;
        this.applyAvailability();
        this.setOpen(available && this.readState() === "open", available);
    }
    applyAvailability() {
        const toggle = document.querySelector(TOGGLE_SELECTOR);
        const analysisEnabled = YoastConfiguration.isAnalysisEnabled();
        const visible = {
            analysis: analysisEnabled,
            preview: toggle?.dataset["yoastSnippetPreview"] === "1",
            insights: analysisEnabled,
        };
        const tabs = Array.from(this.element.querySelectorAll("[data-yoast-tab]"));
        for (const tab of tabs) {
            const isVisible = visible[tab.dataset["yoastTab"]] ?? false;
            tab.parentElement.hidden = !isVisible;
            this.element.querySelector("#" + tab.getAttribute("aria-controls")).hidden = !isVisible;
        }
        this.element.querySelector(".yoast-seo-score-bar").hidden = !analysisEnabled;
        this.element.querySelector(".nav-tabs").hidden = tabs.filter((tab) => !tab.parentElement.hidden).length < 2;
        const firstVisible = tabs.find((tab) => !tab.parentElement.hidden);
        if (firstVisible && !tabs.some((tab) => tab.classList.contains("active") && !tab.parentElement.hidden)) {
            this.activate(firstVisible, tabs);
        }
        this.renderEditLink(toggle);
    }
    // Without the tab module, which may not be loaded yet
    activate(tab, tabs) {
        for (const other of tabs) {
            const active = other === tab;
            other.classList.toggle("active", active);
            other.setAttribute("aria-selected", String(active));
            this.element.querySelector("#" + other.getAttribute("aria-controls")).classList.toggle("active", active);
        }
    }
    renderEditLink(toggle) {
        const container = this.element.querySelector("[data-yoast-edit-link]");
        const editUrl = toggle?.dataset["yoastEditUrl"];
        const contextualUrl = toggle?.dataset["yoastContextualEditUrl"];
        if (!editUrl) {
            container.innerHTML = "";
        }
        else if (contextualUrl) {
            container.innerHTML = `<typo3-backend-contextual-record-edit-trigger class="btn btn-default btn-sm"
        url="${escape(contextualUrl)}" edit-url="${escape(editUrl)}">${label("editSeoFields")}</typo3-backend-contextual-record-edit-trigger>`;
        }
        else {
            container.innerHTML = `<a class="btn btn-default btn-sm" href="${escape(editUrl)}">${label("editSeoFields")}</a>`;
        }
    }
    setOpen(open, persist = true) {
        this.element.hidden = !open;
        if (!open) {
            // Marks of a closed panel could not be switched off anymore
            this.switchOffMarks();
        }
        // Align with the editor area, below the doc header's button row
        this.element.style.top = (this.iframe?.parentElement?.getBoundingClientRect().top ?? 0) + "px";
        // Shrink the editor next to the panel instead of covering it
        if (this.iframe?.parentElement) {
            this.iframe.parentElement.style.marginRight = open ? `var(${WIDTH_PROPERTY})` : "";
        }
        const toggle = document.querySelector(TOGGLE_SELECTOR);
        toggle?.classList.toggle("active", open);
        toggle?.setAttribute("aria-pressed", String(open));
        if (persist)
            this.writeState(open ? "open" : "closed");
    }
    switchOffMarks() {
        document.dispatchEvent(new CustomEvent("yoast-marker-change", { detail: { active: false } }));
    }
    initializeResize() {
        let startX = 0;
        let startWidth = 0;
        const move = (event) => this.applyWidth(startWidth + startX - event.clientX);
        const stop = () => {
            this.handle.removeEventListener("pointermove", move);
            document.body.classList.remove("yoast-visual-editor-resizing");
            Client.set(WIDTH_KEY, String(this.width()));
        };
        this.handle.addEventListener("pointerdown", (event) => {
            if (event.button !== 0)
                return;
            event.preventDefault();
            startX = event.clientX;
            startWidth = this.width();
            this.handle.setPointerCapture(event.pointerId);
            this.handle.addEventListener("pointermove", move);
            this.handle.addEventListener("pointerup", stop, { once: true });
            document.body.classList.add("yoast-visual-editor-resizing");
        });
        this.handle.addEventListener("keydown", (event) => {
            const step = { ArrowLeft: KEYBOARD_STEP, ArrowRight: -KEYBOARD_STEP }[event.key];
            if (step === undefined)
                return;
            event.preventDefault();
            this.applyWidth(this.width() + step);
            Client.set(WIDTH_KEY, String(this.width()));
        });
        this.handle.addEventListener("dblclick", () => {
            Client.unset(WIDTH_KEY);
            this.applyWidth(DEFAULT_WIDTH);
        });
    }
    width() {
        return Number(this.handle.getAttribute("aria-valuenow"));
    }
    applyWidth(width) {
        const maxWidth = Math.max(MIN_WIDTH, Math.round(window.innerWidth * MAX_WIDTH_RATIO));
        const clamped = Math.round(Math.min(Math.max(width, MIN_WIDTH), maxWidth));
        document.documentElement.style.setProperty(WIDTH_PROPERTY, clamped + "px");
        this.handle.setAttribute("aria-valuenow", String(clamped));
        this.handle.setAttribute("aria-valuemax", String(maxWidth));
    }
    readState() {
        try {
            return window.sessionStorage.getItem(PANEL_STATE_KEY);
        }
        catch {
            return null;
        }
    }
    writeState(state) {
        try {
            window.sessionStorage.setItem(PANEL_STATE_KEY, state);
        }
        catch {
            // Storage unavailable; the panel just starts closed next time
        }
    }
}
