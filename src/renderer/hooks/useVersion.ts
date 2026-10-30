import { compareVersions } from 'compare-versions'
import dayjs from 'dayjs'
import { useAtomValue } from 'jotai'
import { useEffect, useMemo, useState } from 'react'
import { remoteConfigAtom } from '@/stores/atoms'
import { CHATBOX_BUILD_CHANNEL, CHATBOX_BUILD_PLATFORM } from '@/variables'
import platform from '../platform'

function getInitialTime() {
  let initialTime = parseInt(localStorage.getItem('initial-time') || '')
  if (!initialTime) {
    initialTime = Date.now()
    localStorage.setItem('initial-time', `${initialTime}`)
  }

  return initialTime
}

export function isFirstDay(): boolean {
  const initialTime = getInitialTime()
  const today = dayjs()
  const installDay = dayjs(initialTime)

  // Compare only the date part (year, month, day) in user's local timezone
  // This ensures the comparison is based on the user's current timezone,
  // which is more intuitive for the user experience
  return today.isSame(installDay, 'day')
}

export default function useVersion() {
  const remoteConfig = useAtomValue(remoteConfigAtom)
  const [version, _setVersion] = useState('')
  const needCheckUpdate = false
  const isStoreReviewPlatform =
    CHATBOX_BUILD_PLATFORM === 'ios' ||
    (CHATBOX_BUILD_PLATFORM === 'android' && CHATBOX_BUILD_CHANNEL === 'google_play')
  const isExceeded = useMemo(
    () =>
      isStoreReviewPlatform &&
      Date.now() - getInitialTime() < 24 * 3600 * 1000 &&
      version &&
      remoteConfig.current_version &&
      compareVersions(version, remoteConfig.current_version) === 1,
    [version, remoteConfig]
  )
  // Read the local app version only. The remote update check
  // (api.chatboxai.app/chatbox_need_update) was removed with the
  // Chatbox-hosted services; Folios makes no automatic update request.
  useEffect(() => {
    void platform.getVersion().then((version) => {
      _setVersion(version)
    })
  }, [])

  // True when all async data needed to evaluate isExceeded has loaded.
  // Folios no longer fetches remote config, so on store platforms (iOS /
  // Google Play of upstream Chatbox) this can never resolve; the Folios web
  // build is not a store platform and always reports true.
  const isExceededResolved = isStoreReviewPlatform ? !!(version && remoteConfig.current_version) : true

  return {
    version,
    versionLoaded: !!version,
    isExceeded,
    isExceededResolved,
    needCheckUpdate,
  }
}
