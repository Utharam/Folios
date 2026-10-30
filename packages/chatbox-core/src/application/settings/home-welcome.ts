export type HomeWelcomeCardMode = 'none' | 'setup'

export function getHomeWelcomeCardMode(params: {
  providerCount: number
  hideForStoreReview?: boolean
}): HomeWelcomeCardMode {
  if (params.hideForStoreReview) {
    return 'none'
  }

  // No license/account prompt: with no configured provider the card simply
  // points at provider setup (the user's own, BYOK).
  return params.providerCount > 0 ? 'none' : 'setup'
}
