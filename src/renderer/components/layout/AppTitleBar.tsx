import { Box, Flex, Text } from '@mantine/core'
import { TestId } from '@shared/automation/testids'
import { FOLIOS_NAME } from '@shared/brand'
import { useNavigate } from '@tanstack/react-router'
import { atom, useAtomValue, useSetAtom } from 'jotai'
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { FORCE_ENABLE_DEV_PAGES } from '@/dev/devToolsConfig'
import useNeedRoomForWinControls from '@/hooks/useNeedRoomForWinControls'
import { useIsSmallScreen } from '@/hooks/useScreenChange'
import platform from '@/platform'
import ThemeSwitchButton from '../dev/ThemeSwitchButton'
import WindowControls from './WindowControls'

/** Width kept clear for the macOS traffic lights. */
const MAC_WINDOW_CONTROLS_WIDTH = 80

const titleBarSlotAtom = atom<HTMLElement | null>(null)

/**
 * Height of the app title bar, or 0 when the layout has none (small screens keep a per-page header).
 * Web and touch devices get a taller bar for easier pointing.
 */
export function useAppTitleBarHeight() {
  const isSmallScreen = useIsSmallScreen()
  if (isSmallScreen) {
    return 0
  }
  return platform.isDesktopLike ? 40 : 44
}

/**
 * One row across the top of the window: the app name over the content, the current
 * page's title and actions (rendered into the slot by `TitleBarContent`), and the
 * window buttons on Windows/Linux. Empty space drags the window.
 */
export function AppTitleBar() {
  const navigate = useNavigate()
  const height = useAppTitleBarHeight()
  const { needRoomForMacWindowControls } = useNeedRoomForWinControls()
  const setSlot = useSetAtom(titleBarSlotAtom)

  if (!height) {
    return null
  }

  return (
    <Flex h={height} align="center" className="title-bar relative z-[1] flex-none" data-testid={TestId.layout.titleBar}>
      <Flex
        align="center"
        gap="xs"
        h="100%"
        pe="xs"
        ps={needRoomForMacWindowControls ? MAC_WINDOW_CONTROLS_WIDTH : 'md'}
        className="flex-none box-border"
      >
        <Flex align="center" gap="xs" miw={0} className="controls cursor-pointer" onClick={() => navigate({ to: '/' })}>
          <Text
            span
            fz={16}
            fw={600}
            lh="20px"
            c="chatbox-primary"
            truncate
            style={{ fontFamily: "Georgia, 'Times New Roman', serif", letterSpacing: '-0.01em' }}
          >
            {FOLIOS_NAME}
          </Text>
        </Flex>
        {FORCE_ENABLE_DEV_PAGES && (
          <Box className="controls">
            <ThemeSwitchButton size="xs" />
          </Box>
        )}
      </Flex>
      <Flex ref={setSlot} align="center" gap="xs" flex={1} miw={0} h="100%" px="md" />
      <WindowControls height={height} />
    </Flex>
  )
}

/** Renders the current page's title row into the app title bar. */
export function TitleBarContent({ children }: { children: ReactNode }) {
  const slot = useAtomValue(titleBarSlotAtom)
  return slot ? createPortal(children, slot) : null
}
