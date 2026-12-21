import { extractBody } from "@maxserv/yoast-seo-visual-editor/visual-editor/content.js"
import Highlighter from "@maxserv/yoast-seo-visual-editor/visual-editor/highlight.js"
import Panel, { TOGGLE_SELECTOR } from "@maxserv/yoast-seo-visual-editor/visual-editor/panel.js"
import DocumentService from "@typo3/core/document-service.js"
import { onMessage } from "@typo3/visual-editor/Shared/iframe-messaging.js"
import { showHiddenActive } from "@typo3/visual-editor/Shared/local-stores.js"
import analysis from "@yoast/yoast-seo-for-typo3/analysis.js"
import AnalysisResult from "@yoast/yoast-seo-for-typo3/analysis-result.js"
import { getResult } from "@yoast/yoast-seo-for-typo3/helpers/results.js"
import "@yoast/yoast-seo-for-typo3/insights.js"
import StatusIcon from "@yoast/yoast-seo-for-typo3/status-icon.js"
import store from "@yoast/yoast-seo-for-typo3/store.js"
import { State, YoastAnalysis, YoastAnalysisResultItem, YoastConfig } from "@yoast/yoast-seo-for-typo3/types/yoast"
import YoastConfiguration from "@yoast/yoast-seo-for-typo3/yoast-configuration.js"
import yoastPlugin from "@yoast/yoast-seo-for-typo3/yoast-plugin.js"

/**
 * Shows the analysis inside the EXT:visual_editor module, re-analyses the
 * iframe content while editing and highlights the marks of the selected assessment.
 */
class VisualEditor {
  private iframe: HTMLIFrameElement | null = null
  private panel: Panel | null = null
  private highlighter: Highlighter | null = null
  private pageId = 0
  private languageId = 0
  private activeMarkerId: string | null = null
  private lastAnalysis: YoastAnalysis | null = null
  private refreshTimeout: number | undefined
  private isPluginInitialized = false

  /**
   * @param configuration Of the page the module was loaded with, which may have no Yoast SEO;
   *                      what gets analysed is the configuration on the toggle
   */
  public async initialize(configuration: YoastConfig): Promise<void> {
    // The module can be imported before the panel in the footer is parsed
    await DocumentService.ready()
    this.iframe = document.querySelector<HTMLIFrameElement>("iframe.visual-editor-iframe")
    // Before the panel, which reads the stored configuration
    this.reload()
    this.panel = new Panel(this.iframe)
    if (!this.iframe) return
    this.highlighter = new Highlighter(this.iframe)
    this.pageId = Number(configuration.requestData.pageId)
    this.languageId = Number(configuration.requestData.languageId)

    onMessage("pageChanged", (detail) => this.onPageChanged(detail))
    // Also sent when the iframe (re)loads, e.g. after a save
    onMessage("updateEditorState", () => this.scheduleRefresh())
    // Delayed so the iframe has toggled .ve-hidden
    showHiddenActive.addEventListener("change", () => this.scheduleRefresh())
    document.addEventListener("yoast-marker-change", (event) => this.onMarkerChange((event as CustomEvent).detail))
    store.subscribe((state) => this.onStateChange(state))
    // Dispatched after the visual editor saved page fields, e.g. the title the preview shows
    const onPageSaved = () => void this.reloadWithFreshConfiguration()
    window.top?.document.addEventListener("typo3:pagetree:refresh", onPageSaved)
    window.addEventListener("pagehide", () => window.top?.document.removeEventListener("typo3:pagetree:refresh", onPageSaved), {
      once: true,
    })
  }

  private bodyLoader(): (() => Promise<string>) | undefined {
    if (!this.iframe) return undefined
    return async () => extractBody(await this.loadedDocument())
  }

  private async onPageChanged(detail: { pageId: number | string; languageId: number | string }): Promise<void> {
    const pageId = Number(detail?.pageId)
    const languageId = Number(detail?.languageId)
    if (pageId === this.pageId && languageId === this.languageId) return
    this.pageId = pageId
    this.languageId = languageId
    this.activeMarkerId = null

    await this.docHeaderSwapped()
    // Before syncing the panel, which reads the new page's configuration
    this.reload()
    this.panel?.sync()
  }

  private reload(): void {
    const json = document.querySelector<HTMLElement>(TOGGLE_SELECTOR)?.dataset["yoastConfiguration"]
    if (!json) return
    const configuration: YoastConfig = JSON.parse(json)
    if (this.isPluginInitialized) {
      yoastPlugin.reload(configuration, this.bodyLoader())
      return
    }
    this.isPluginInitialized = true
    yoastPlugin.initialize(configuration, this.bodyLoader())
    if (!YoastConfiguration.isAnalysisEnabled()) {
      // yoastPlugin skips these then, but a page navigated to later may have the analysis enabled
      new StatusIcon().init()
      new AnalysisResult().init()
    }
  }

  // The toggle's configuration, e.g. the focus keyphrase, is from when the doc header was rendered
  private async reloadWithFreshConfiguration(): Promise<void> {
    const { pageId, languageId } = this
    try {
      const response = await fetch(window.location.href)
      const json = response.ok
        ? new DOMParser()
            .parseFromString(await response.text(), "text/html")
            .querySelector<HTMLElement>(TOGGLE_SELECTOR)?.dataset["yoastConfiguration"]
        : undefined
      // Navigated to another page meanwhile, which onPageChanged() reloads
      if (pageId !== this.pageId || languageId !== this.languageId) return
      const toggle = document.querySelector<HTMLElement>(TOGGLE_SELECTOR)
      if (json && toggle) toggle.dataset["yoastConfiguration"] = json
    } catch (error) {
      console.error("yoast-seo-visual-editor could not refetch the configuration", error)
    }
    this.reload()
  }

  private onMarkerChange({ id, active }: { id?: string; active: boolean }) {
    this.activeMarkerId = active ? id! : null
    this.highlight(true)
  }

  private onStateChange(state: State): void {
    if (state.analysis && state.analysis !== this.lastAnalysis) {
      this.lastAnalysis = state.analysis
      this.highlight(false)
    }
  }

  private scheduleRefresh(): void {
    window.clearTimeout(this.refreshTimeout)
    this.refreshTimeout = window.setTimeout(() => this.refresh(), 800)
  }

  private async refresh(): Promise<void> {
    const doc = this.iframe?.contentDocument
    // The initial analysis still needs the title, URL etc. from the frontend request
    if (!doc || !store.getState().content || !YoastConfiguration.isAnalysisEnabled()) return

    store.updateContent({ body: extractBody(doc) })
    await analysis.refresh()
  }

  // The visual editor fetches the module for the new page and replaces the doc header with its one
  private docHeaderSwapped(): Promise<void> {
    const parent = document.querySelector(".module-docheader")?.parentNode
    if (!parent) return Promise.resolve()
    return new Promise((resolve) => {
      const observer = new MutationObserver(() => {
        observer.disconnect()
        resolve()
      })
      observer.observe(parent, { childList: true })
    })
  }

  private loadedDocument(): Promise<Document> {
    const iframe = this.iframe!
    const doc = iframe.contentDocument
    if (doc?.readyState === "complete" && doc.URL !== "about:blank") {
      return Promise.resolve(doc)
    }
    return new Promise((resolve) =>
      iframe.addEventListener("load", () => resolve(iframe.contentDocument!), {
        once: true,
      })
    )
  }

  private highlight(scrollIntoView: boolean): void {
    this.highlighter?.highlight(
      this.activeMarkerId === null ? null : this.findResult(this.activeMarkerId),
      store.getState().content?.body ?? "",
      scrollIntoView
    )
  }

  private findResult(id: string): YoastAnalysisResultItem | null {
    const state = store.getState()
    if (!state.analysis) return null
    for (const [type, subtype] of [
      ["seo", ""],
      ["readability", null],
      ["inclusiveLanguage", null],
    ] as const) {
      const result = getResult(state.analysis, type, subtype)?.results.find((item) => item.identifier === id)
      if (result) return result
    }
    return null
  }
}

export default new VisualEditor()
