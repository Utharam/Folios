/**
 * Folios starts with an empty library. The legacy Chatbox seed path is
 * intentionally disabled: new installs must not create demo sessions or load
 * static/download.chatboxai.app assets. Existing sessions are never touched.
 */
export function initData(): Promise<void> {
  return Promise.resolve()
}
