import initializeResize, { WIDTH_PROPERTY } from "@maxserv/yoast-seo-visual-editor/visual-editor/resize-handle.js";
import BrowserSession from "@typo3/backend/storage/browser-session.js";
import { setAttributes } from "@yoast/yoast-seo-for-typo3/helpers/attributes.js";
import { getResult } from "@yoast/yoast-seo-for-typo3/helpers/results.js";
import store from "@yoast/yoast-seo-for-typo3/store.js";
import YoastConfiguration from "@yoast/yoast-seo-for-typo3/yoast-configuration.js";
export const TOGGLE_SELECTOR = "[data-yoast-visual-editor-toggle]";
const STATE_KEY = "yoast-seo-visual-editor-panel";
/**
 * The Yoast SEO panel next to the editor iframe, toggled by the doc header button.
 * Its markup is rendered by VisualEditorButtonBarListener (Templates/Panel.html).
 */
export default class Panel {
    constructor(iframe) {
        this.iframe = iframe;
        this.element = document.querySelector(".yoast-visual-editor-panel");
        initializeResize(this.element.querySelector(".yoast-visual-editor-resize"));
        this.onStateChange(store.getState());
        store.subscribe((state) => this.onStateChange(state));
        this.sync();
        window.addEventListener("resize", () => this.alignTop());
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
    /**
     * Re-applies the state to a doc header the visual editor swapped in; hidden
     * when the new page has no toggle, i.e. no Yoast SEO
     */
    sync() {
        const available = document.querySelector(TOGGLE_SELECTOR) !== null;
        this.applyAvailability();
        this.setOpen(available && BrowserSession.get(STATE_KEY) === "open", available);
    }
    onStateChange(state) {
        if (!state.analysis) {
            // The components only show their loading state without results, e.g. after navigating to another page;
            // r2wc ignores a removed attribute
            this.element
                .querySelectorAll("yoast-analysis-result")
                .forEach((element) => element.setAttribute("analysis", "null"));
            this.element
                .querySelectorAll("yoast-status-icon")
                .forEach((element) => element.setAttribute("analysis-done", "false"));
        }
        const inclusiveLanguage = this.element.querySelector('[data-yoast-card="inclusiveLanguage"]');
        if (inclusiveLanguage) {
            inclusiveLanguage.hidden = !(state.analysis && getResult(state.analysis, "inclusiveLanguage", null)?.results.some((item) => item.text));
        }
        // yoast_seo feeds these from the FormEngine fields, which the visual editor does not have
        setAttributes(this.element.querySelector("yoast-title-progress-bar"), {
            title: state.content?.title ?? "",
        });
        setAttributes(this.element.querySelector("yoast-description-progress-bar"), {
            description: state.content?.metadata.description ?? "",
        });
    }
    // Visibility of tabs and score bar is up to the CSS, based on these flags
    applyAvailability() {
        const toggle = document.querySelector(TOGGLE_SELECTOR);
        const analysis = YoastConfiguration.isAnalysisEnabled();
        const preview = toggle?.dataset["yoastSnippetPreview"] === "1";
        this.element.dataset["analysis"] = String(analysis);
        this.element.dataset["preview"] = String(preview);
        // The tab module skips disabled tabs in its arrow key navigation
        this.element.querySelector('[data-yoast-tab="preview"]').disabled = !preview;
        const active = this.element.querySelector(".nav-link.active")?.dataset["yoastTab"];
        if (!analysis && active !== "preview") {
            this.activate("preview");
        }
        else if (!preview && active === "preview") {
            this.activate("analysis");
        }
        const editLink = this.element.querySelector("[data-yoast-edit-link]");
        const editLinkAttributes = toggle?.dataset["yoastEditLink"];
        editLink.hidden = !editLinkAttributes;
        if (editLinkAttributes) {
            setAttributes(editLink, JSON.parse(editLinkAttributes));
        }
    }
    // Without the tab module, which may not be loaded yet
    activate(name) {
        this.element.querySelectorAll("[data-yoast-tab]").forEach((tab) => {
            const active = tab.dataset["yoastTab"] === name;
            tab.classList.toggle("active", active);
            tab.setAttribute("aria-selected", String(active));
            // The tab module's roving tabindex
            tab.tabIndex = active ? 0 : -1;
            this.element.querySelector(`[data-yoast-pane="${tab.dataset["yoastTab"]}"]`).classList.toggle("active", active);
        });
    }
    setOpen(open, persist = true) {
        this.element.hidden = !open;
        if (!open) {
            // Marks of a closed panel could not be switched off anymore
            this.switchOffMarks();
        }
        this.alignTop();
        // Shrink the editor next to the panel instead of covering it
        if (this.iframe?.parentElement) {
            this.iframe.parentElement.style.marginRight = open ? `var(${WIDTH_PROPERTY})` : "";
        }
        const toggle = document.querySelector(TOGGLE_SELECTOR);
        toggle?.classList.toggle("active", open);
        toggle?.setAttribute("aria-pressed", String(open));
        if (persist)
            BrowserSession.set(STATE_KEY, open ? "open" : "closed");
    }
    // Align with the editor area, below the doc header's button row
    alignTop() {
        this.element.style.top = (this.iframe?.parentElement?.getBoundingClientRect().top ?? 0) + "px";
    }
    switchOffMarks() {
        document.dispatchEvent(new CustomEvent("yoast-marker-change", { detail: { active: false } }));
    }
}
