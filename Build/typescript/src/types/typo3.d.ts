declare module "@typo3/visual-editor/Shared/iframe-messaging.js" {
  export function onMessage(command: string, callback: (detail: any) => void): () => void
  export function onMessageDebounced(command: string, callback: (detail: any) => void, delay?: number): () => void
}

declare module "@typo3/visual-editor/Shared/local-stores.js" {
  export const showHiddenActive: EventTarget & { get(): boolean }
}

declare module "@typo3/core/document-service.js" {
  const DocumentService: { ready(): Promise<Document> }
  export default DocumentService
}

declare module "@typo3/backend/storage/client.js" {
  const Client: {
    get(key: string): string | null
    set(key: string, value: string): void
    unset(key: string): void
  }
  export default Client
}

declare module "@typo3/backend/storage/browser-session.js" {
  const BrowserSession: {
    get(key: string): string | null
    set(key: string, value: string): void
  }
  export default BrowserSession
}
