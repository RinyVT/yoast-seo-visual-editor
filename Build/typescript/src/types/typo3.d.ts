declare module "@typo3/visual-editor/Shared/iframe-messaging.js" {
  export function onMessage(command: string, callback: (detail: any) => void): () => void
  export function onMessageDebounced(command: string, callback: (detail: any) => void, delay?: number): () => void
}

declare module "@typo3/visual-editor/Shared/local-stores.js" {
  export const showHiddenActive: EventTarget & { get(): boolean }
}
