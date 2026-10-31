import NiceModal, { useModal } from '@ebay/nice-modal-react'
import {
  Avatar,
  Button,
  FileButton,
  Flex,
  Select,
  Stack,
  Switch,
  Text,
  Textarea,
  TextInput,
  UnstyledButton,
} from '@mantine/core'
import { UNSORTED_ROOM_ID } from '@shared/folios'
import type { CopilotDetail } from '@shared/types'
import { IconFileText, IconMessageCircle2Filled, IconPhoto, IconUpload } from '@tabler/icons-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { v4 as uuidv4 } from 'uuid'
import { currentBlobStorage } from '@/adapters/CurrentBlobStorage'
import { AdaptiveModal } from '@/components/common/AdaptiveModal'
import { ScalableIcon } from '@/components/common/ScalableIcon'
import { handleImageInputAndSave, ImageInStorage } from '@/components/Image'
import { useCopilotMemory } from '@/hooks/useCopilots'
import { useIsSmallScreen } from '@/hooks/useScreenChange'
import { navigateToSettings } from '@/modals/settings-navigation'
import { trackingEvent } from '@/packages/event'
import { StorageKeyGenerator } from '@/storage/StoreStorage'
import { DEFAULT_RULE_ID, readRules } from '@/stores/rulesStore'
import { CopilotMemoriesList } from './CopilotMemoriesList'

const MAX_IMAGE_SIZE = 5 * 1024 * 1024 // 5MB

export interface CopilotSettingsModalProps {
  copilot?: CopilotDetail | null
  onSave: (copilot: CopilotDetail) => void
  onDelete?: (id: string) => void
  mode?: 'create' | 'edit'
}

interface RuleOption {
  value: string
  label: string
}

const CopilotSettingsModal = NiceModal.create(
  ({ copilot, onSave, onDelete: _onDelete, mode = 'create' }: CopilotSettingsModalProps) => {
    const modal = useModal()
    const { t } = useTranslation()
    const isSmallScreen = useIsSmallScreen()
    const [formData, setFormData] = useState<CopilotDetail | null>(null)
    const [errors, setErrors] = useState<Record<string, string>>({})
    const { readEnabled: readCopilotMemoryEnabled, setEnabled: setCopilotMemory } = useCopilotMemory()
    const [memoryEnabled, setMemoryEnabled] = useState<boolean>()
    const [ruleOptions, setRuleOptions] = useState<RuleOption[]>([])
    const [activeRuleId, setActiveRuleId] = useState<string>(DEFAULT_RULE_ID)
    const isUnsortedRoom = formData?.id === UNSORTED_ROOM_ID

    useEffect(() => {
      if (!modal.visible) return

      let active = true
      if (copilot) {
        setFormData({ ...copilot })
        setActiveRuleId(copilot.activeRuleId ?? DEFAULT_RULE_ID)
        if (copilot.id === UNSORTED_ROOM_ID) {
          // Unsorted has no room memory of its own; it always follows global memory.
          setMemoryEnabled(false)
        } else {
          setMemoryEnabled(undefined)
          readCopilotMemoryEnabled(copilot.id)
            .then((enabled) => {
              if (active) setMemoryEnabled(enabled)
            })
            .catch((error) => console.error('CopilotSettingsModal: failed to load memory ownership', error))
        }
      } else {
        setFormData({
          id: uuidv4(),
          name: '',
          prompt: '',
          description: '',
        })
        setActiveRuleId(DEFAULT_RULE_ID)
        setMemoryEnabled(true)
      }
      readRules()
        .then((rules) => {
          if (!active) return
          setRuleOptions(rules.map((rule) => ({ value: rule.id, label: rule.name })))
        })
        .catch((error) => console.error('CopilotSettingsModal: failed to load rules', error))
      setErrors({})

      // Snapshot the switch when the modal opens; it is applied on save like every
      // other field, so later changes elsewhere must not overwrite the draft.
      return () => {
        active = false
      }
    }, [modal.visible, copilot, readCopilotMemoryEnabled])

    const updateField = <K extends keyof CopilotDetail>(field: K, value: CopilotDetail[K]) => {
      if (!formData) return
      setFormData({ ...formData, [field]: value })
      if (errors[field]) {
        setErrors({ ...errors, [field]: '' })
      }
    }

    const handleIconUpload = (file: File | null) => {
      if (!file || !formData) return
      if (file.size > MAX_IMAGE_SIZE) {
        setErrors((prev) => ({ ...prev, avatar: t('Support jpg or png file smaller than 5MB') }))

        return
      }
      const key = StorageKeyGenerator.picture(`copilot-icon:${formData.id}`)
      handleImageInputAndSave(
        file,
        key,
        () => {
          updateField('avatar', { type: 'storage-key', storageKey: key })
        },
        (k, v) => currentBlobStorage.set(k, v)
      )
    }

    const handleBackgroundUpload = (file: File | null) => {
      if (!file || !formData) return
      if (file.size > MAX_IMAGE_SIZE) {
        setErrors((prev) => ({ ...prev, backgroundImage: t('Support jpg or png file smaller than 5MB') }))
        return
      }
      const key = StorageKeyGenerator.picture(`copilot-bg:${formData.id}`)
      handleImageInputAndSave(
        file,
        key,
        () => {
          updateField('backgroundImage', { type: 'storage-key', storageKey: key })
        },
        (k, v) => currentBlobStorage.set(k, v)
      )
    }

    const validate = (): boolean => {
      if (!formData) return false
      const newErrors: Record<string, string> = {}

      if (!formData.name?.trim()) {
        newErrors.name = t('cannot be empty')
      }

      setErrors(newErrors)
      return Object.keys(newErrors).length === 0
    }

    const handleClose = () => {
      modal.resolve()
      modal.hide()
    }

    const handleManageRules = () => {
      handleClose()
      navigateToSettings('/rules')
    }

    const handleSave = () => {
      if (!formData || memoryEnabled === undefined) return
      if (!validate()) return

      // The legacy `prompt` rides along untouched for migration compatibility;
      // a room's instructions now come from the shared rule chosen by activeRuleId.
      const trimmedData = {
        createdAt: Date.now(),
        ...formData,
        activeRuleId: activeRuleId || DEFAULT_RULE_ID,
        name: formData.name.trim(),
        description: formData.description?.trim(),
        updatedAt: Date.now(),
      }

      onSave(trimmedData)
      if (!isUnsortedRoom) setCopilotMemory({ id: trimmedData.id, name: trimmedData.name }, memoryEnabled)
      trackingEvent(mode === 'edit' ? 'edit_copilot' : 'create_copilot', { event_category: 'user' })
      modal.resolve(trimmedData)
      modal.hide()
    }

    if (!formData) return null

    return (
      <AdaptiveModal
        opened={modal.visible}
        onClose={handleClose}
        title={t('Copilot Settings')}
        centered
        size="lg"
        trapFocus={false}
      >
        <Stack
          gap="md"
          className="max-h-[70vh] overflow-y-auto border border-solid border-chatbox-border-primary rounded-lg p-sm"
        >
          {/* Title */}
          <TextInput
            label={
              <Text size="sm" fw={500}>
                {t('Title')}
                <Text component="span" c="red">
                  *
                </Text>
              </Text>
            }
            placeholder={t('Title') || ''}
            value={formData.name || ''}
            onChange={(e) => updateField('name', e.currentTarget.value)}
            error={errors.name}
            autoFocus={!isSmallScreen}
          />

          {/* Icon and Background Image */}
          <Flex gap="xl">
            {/* Icon Upload */}
            <Stack gap="xs" className="flex-1">
              <Text size="sm" fw={500}>
                {t('Icon')}
              </Text>
              <Flex align="center" gap="sm">
                {formData.avatar?.type === 'storage-key' || formData.avatar?.type === 'url' || formData.picUrl ? (
                  <Avatar
                    src={formData.avatar?.type === 'url' ? formData.avatar.url : formData.picUrl || ''}
                    alt={formData.name}
                    size={48}
                    radius="lg"
                    className="flex-shrink-0 border border-solid border-chatbox-border-primary"
                  >
                    {formData.avatar?.type === 'storage-key' ? (
                      <ImageInStorage
                        storageKey={formData.avatar.storageKey}
                        className="object-cover object-center w-full h-full"
                      />
                    ) : (
                      formData.name?.charAt(0)?.toUpperCase()
                    )}
                  </Avatar>
                ) : (
                  <Stack
                    w={48}
                    h={48}
                    align="center"
                    justify="center"
                    className="rounded-lg bg-chatbox-background-brand-secondary"
                  >
                    <ScalableIcon icon={IconMessageCircle2Filled} size={28} className="text-chatbox-tint-brand" />
                  </Stack>
                )}
                <FileButton onChange={handleIconUpload} accept="image/png,image/jpeg">
                  {(props) => (
                    <Button
                      {...props}
                      variant="outline"
                      size="xs"
                      leftSection={<ScalableIcon icon={IconUpload} size={14} />}
                    >
                      {t('Upload')}
                    </Button>
                  )}
                </FileButton>
              </Flex>
              {errors.avatar && (
                <Text size="xs" c="red">
                  {errors.avatar}
                </Text>
              )}
            </Stack>

            {/* Background Image Upload */}
            <Stack gap="xs" className="flex-1">
              <Text size="sm" fw={500}>
                {t('Set Background Image')}
              </Text>
              <Flex align="center" gap="sm">
                {formData.backgroundImage ? (
                  <Avatar
                    src={formData.backgroundImage?.type === 'url' ? formData.backgroundImage.url : ''}
                    size={48}
                    radius="lg"
                    className="flex-shrink-0 border border-solid border-chatbox-border-primary"
                  >
                    {formData.backgroundImage?.type === 'storage-key' && (
                      <ImageInStorage
                        storageKey={formData.backgroundImage.storageKey}
                        className="object-cover object-center w-full h-full"
                      />
                    )}
                  </Avatar>
                ) : (
                  <Stack
                    w={48}
                    h={48}
                    align="center"
                    justify="center"
                    className="rounded-lg bg-chatbox-background-secondary border border-dashed border-chatbox-border-primary"
                  >
                    <ScalableIcon icon={IconPhoto} size={20} className="text-chatbox-tint-tertiary" />
                  </Stack>
                )}
                <FileButton onChange={handleBackgroundUpload} accept="image/png,image/jpeg">
                  {(props) => (
                    <Button
                      {...props}
                      variant="outline"
                      size="xs"
                      leftSection={<ScalableIcon icon={IconUpload} size={14} />}
                    >
                      {t('Upload')}
                    </Button>
                  )}
                </FileButton>
              </Flex>
              {errors.backgroundImage && (
                <Text size="xs" c="red">
                  {errors.backgroundImage}
                </Text>
              )}
            </Stack>
          </Flex>

          {/* Description */}
          <Textarea
            label={
              <Text size="sm" fw={500}>
                {t('Description')}
              </Text>
            }
            placeholder={t('Description') || ''}
            value={formData.description || ''}
            onChange={(e) => updateField('description', e.currentTarget.value)}
            error={errors.description}
            minRows={3}
            maxRows={5}
            autosize
          />

          {/* Active rule */}
          <Stack gap={2}>
            <Select
              label={
                <Text size="sm" fw={500}>
                  {t('Active rule')}
                </Text>
              }
              aria-label={t('Active rule') ?? undefined}
              description={t('Its instructions apply to every discussion in this room.')}
              data={ruleOptions}
              value={activeRuleId}
              onChange={(value) => setActiveRuleId(value ?? DEFAULT_RULE_ID)}
              comboboxProps={{ withinPortal: true, withArrow: true }}
            />
            <UnstyledButton
              onClick={handleManageRules}
              aria-label={t('Manage rules') ?? undefined}
              className="inline-flex w-fit items-center gap-1 rounded text-xs text-chatbox-tint-secondary hover:text-chatbox-tint-primary"
            >
              <ScalableIcon icon={IconFileText} size={14} />
              {t('Manage rules')}
            </UnstyledButton>
          </Stack>

          {/* Memory */}
          <Stack gap="xs">
            {isUnsortedRoom ? (
              <Stack gap={2}>
                <Text size="sm" fw={500}>
                  {t('Room Memory')}
                </Text>
                <Text size="xs" c="dimmed">
                  {t('Uses global memory')}
                </Text>
              </Stack>
            ) : (
              <Flex justify="space-between" align="center" gap="md" wrap="nowrap">
                <Stack gap={2} className="min-w-0">
                  <Text size="sm" fw={500}>
                    {t('Room Memory')}
                  </Text>
                  <Text size="xs" c="dimmed">
                    {t('All discussions in this room share this memory. Off means this room remembers nothing.')}
                  </Text>
                </Stack>
                <Switch
                  checked={memoryEnabled ?? false}
                  disabled={memoryEnabled === undefined}
                  onChange={(e) => setMemoryEnabled(e.currentTarget.checked)}
                />
              </Flex>
            )}
            {mode === 'edit' && !isUnsortedRoom && <CopilotMemoriesList copilotId={formData.id} />}
          </Stack>
        </Stack>

        {/* Footer Actions */}
        <Flex justify="flex-end" align="center" mt="lg">
          <Flex gap="sm">
            <Button variant="outline" onClick={handleClose}>
              {t('cancel')}
            </Button>
            <Button disabled={memoryEnabled === undefined} onClick={handleSave}>
              {t('save')}
            </Button>
          </Flex>
        </Flex>
      </AdaptiveModal>
    )
  }
)

export default CopilotSettingsModal
