import { createFileRoute, redirect } from '@tanstack/react-router'

/**
 * The legacy Chatbox onboarding and app-funded guide is not a Folios surface.
 * Keep the URL valid for old links, but send people to the rooms landing.
 */
export const Route = createFileRoute('/guide/')({
  beforeLoad: () => {
    throw redirect({ to: '/' })
  },
})
