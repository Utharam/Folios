import { Anchor, Container, Divider, Flex, Image, Stack, Text, Title } from '@mantine/core'
import {
  FOLIOS_NAME,
  FOLIOS_SOURCE_URL,
  FOLIOS_TAGLINE,
  FOLIOS_UPSTREAM_URL,
  UTHARAM_NAME,
  UTHARAM_URL,
} from '@shared/brand'
import { IconArrowLeft } from '@tabler/icons-react'
import { createFileRoute, Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import FoliosMenu from '@/components/folios/FoliosMenu'
import Page from '@/components/layout/Page'
import { useIsSmallScreen } from '@/hooks/useScreenChange'
import useVersion from '@/hooks/useVersion'

export const Route = createFileRoute('/about')({
  component: RouteComponent,
})

const SERIF = "Georgia, 'Times New Roman', serif"

function RouteComponent() {
  const { t } = useTranslation()
  const version = useVersion()
  const isSmallScreen = useIsSmallScreen()
  const versionLabel = version.version ? `Version ${version.version}` : 'Development build'

  return (
    <Page
      title={t('About')}
      left={
        <Link
          to="/"
          aria-label={t('Back to rooms') ?? undefined}
          className="flex h-7 w-7 items-center justify-center rounded-full text-chatbox-tint-secondary hover:bg-chatbox-background-secondary-hover hover:text-chatbox-tint-primary"
        >
          <IconArrowLeft size={16} stroke={1.8} />
        </Link>
      }
      right={<FoliosMenu />}
    >
      <Container size="sm" p={0}>
        <Stack gap="xl" px={isSmallScreen ? 'sm' : 'md'} py={isSmallScreen ? 'xl' : 'md'}>
          <Flex gap="lg" p="md" align="center" className="rounded-lg bg-chatbox-background-secondary">
            <Image h={88} w={88} src="/icons/folio-512.png" alt="" radius="md" className="flex-none" />
            <Stack gap={4} miw={0}>
              <Title order={2} style={{ fontFamily: SERIF }} lh={1.2}>
                {FOLIOS_NAME}
              </Title>
              <Text size="sm" c="chatbox-tertiary">
                by{' '}
                <Anchor href={UTHARAM_URL} target="_blank" rel="noreferrer" size="sm" underline="hover">
                  {UTHARAM_NAME}
                </Anchor>
                {' · '}
                {versionLabel}
              </Text>
              <Text size="sm">{FOLIOS_TAGLINE}</Text>
            </Stack>
          </Flex>

          <Stack gap="sm">
            <Text>
              {FOLIOS_NAME} by {UTHARAM_NAME} is a local-first workspace for long-running discussions and research.
              Bring your own model keys; your conversations stay on this device.
            </Text>
            <Text c="chatbox-tertiary">
              No account. No Folios server. Data stays in your browser, and requests go only to the model and search
              providers you configure.
            </Text>
          </Stack>

          <Divider />

          <Stack gap="sm">
            <Text fw={600}>About this fork</Text>
            <Text size="sm" c="chatbox-tertiary">
              Folios is an independent fork of Chatbox CE, licensed under GPLv3. Upstream:{' '}
              <Anchor href={FOLIOS_UPSTREAM_URL} target="_blank" rel="noreferrer" size="sm" underline="hover">
                chatboxai/chatbox
              </Anchor>
              .
            </Text>
            <Anchor href={FOLIOS_SOURCE_URL} target="_blank" rel="noreferrer" size="sm" underline="hover">
              Fork source
            </Anchor>
          </Stack>
        </Stack>
      </Container>
    </Page>
  )
}
