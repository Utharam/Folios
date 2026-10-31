import { Button, Flex, Text } from '@mantine/core'
import { IconDeviceMobile, IconX } from '@tabler/icons-react'
import { useLocation } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { ICON_SIZE, ICON_STROKE_WIDTH, IconButton } from '@/components/common/IconButton'
import { ScalableIcon } from '@/components/common/ScalableIcon'
import platform from '@/platform'
import { useSettingsStore } from '@/stores/settingsStore'

const IOS_APP_STORE_URL = 'https://apps.apple.com/app/chatbox-ai/id6471368056'
const ANDROID_APK_URL = 'https://chatboxai.app/zh/install?download=android_apk'

/** Web only: whether the app download prompt is still shown on the current page. */
export function useWebAppDownloadPromptVisible() {
  const location = useLocation()
  const dismissed = useSettingsStore((state) => state.chatboxAIDesktopPromptDismissed)
  if (platform.type !== 'web' || dismissed) {
    return false
  }
  return !(location.pathname.startsWith('/settings') || Boolean((location.search as Record<string, unknown>)?.settings))
}

function useDismissWebAppDownloadPrompt() {
  const setSettings = useSettingsStore((state) => state.setSettings)
  return () => setSettings({ chatboxAIDesktopPromptDismissed: true })
}

/** Small-screen web: a dismissible strip under the page header that never covers the composer. */
export function MobileWebDownloadBanner() {
  const { t } = useTranslation()
  const visible = useWebAppDownloadPromptVisible()
  const dismiss = useDismissWebAppDownloadPrompt()

  if (!visible) {
    return null
  }

  const downloadUrl = /iPhone|iPad|iPod/i.test(navigator.userAgent) ? IOS_APP_STORE_URL : ANDROID_APK_URL

  return (
    <Flex
      h={40}
      align="center"
      gap="xs"
      pl="md"
      pr={4}
      className="flex-none border-0 border-b border-solid border-chatbox-border-primary bg-chatbox-background-brand-secondary"
    >
      <ScalableIcon
        icon={IconDeviceMobile}
        size={ICON_SIZE.inline}
        strokeWidth={ICON_STROKE_WIDTH}
        className="text-chatbox-brand shrink-0"
      />
      <Text size="xs" c="chatbox-secondary" flex={1} truncate="end">
        {t('Recommended to use Chatbox App')}
      </Text>
      <Button size="compact-xs" variant="subtle" onClick={() => platform.openLink(downloadUrl)}>
        {t('Download')}
      </Button>
      <IconButton
        icon={IconX}
        iconSize={14}
        size="md"
        color="chatbox-tertiary"
        aria-label={t('Close')}
        onClick={dismiss}
      />
    </Flex>
  )
}
