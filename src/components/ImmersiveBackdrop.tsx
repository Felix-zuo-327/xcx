import { Text, View } from '@tarojs/components'
import Taro, { useDidHide, useDidShow } from '@tarojs/taro'
import type { CSSProperties } from 'react'
import { useEffect, useState } from 'react'

type BackdropVariant = 'home' | 'profile' | 'report' | 'shopping' | 'menu' | 'entry'
type ParticleConfig = [string, string, string, string, string, boolean?]

function isLiteVisualMode() {
  if (typeof window !== 'undefined' && window.location?.href) {
    return window.location.href.includes('visual=lite')
  }

  try {
    const systemInfo = Taro.getSystemInfoSync() as ReturnType<typeof Taro.getSystemInfoSync> & { deviceMemory?: number }
    const platform = String(systemInfo.platform || '').toLowerCase()
    const benchmarkLevel = Number(systemInfo.benchmarkLevel || 0)
    const deviceMemory = Number(systemInfo.deviceMemory || 0)

    return (
      (benchmarkLevel > 0 && benchmarkLevel < 18) ||
      (deviceMemory > 0 && deviceMemory <= 3) ||
      (platform.includes('android') && benchmarkLevel > 0 && benchmarkLevel < 25)
    )
  } catch {
    return true
  }
}

const particles: ParticleConfig[] = [
  ['7%', '12%', '5px', '-1.2s', '8s'],
  ['18%', '31%', '3px', '-4s', '11s'],
  ['30%', '9%', '4px', '-2.8s', '9s'],
  ['43%', '23%', '6px', '-5.4s', '13s'],
  ['56%', '14%', '3px', '-1.8s', '10s'],
  ['67%', '35%', '5px', '-3.1s', '12s'],
  ['78%', '18%', '4px', '-6s', '10s'],
  ['88%', '41%', '6px', '-2.1s', '14s'],
  ['12%', '61%', '4px', '-7s', '12s'],
  ['24%', '77%', '5px', '-2.9s', '15s'],
  ['38%', '64%', '3px', '-5.8s', '10s'],
  ['52%', '82%', '6px', '-3.7s', '13s'],
  ['70%', '68%', '4px', '-1.1s', '11s'],
  ['84%', '79%', '5px', '-4.6s', '14s'],
  ['92%', '9%', '3px', '-6.6s', '12s', true],
  ['5%', '83%', '6px', '-8.2s', '16s', true],
  ['46%', '44%', '4px', '-7.4s', '15s', true],
  ['63%', '5%', '5px', '-4.8s', '13s', true]
]

export function ImmersiveBackdrop({ variant }: { variant: BackdropVariant }) {
  const [active, setActive] = useState(() => {
    const currentPages = Taro.getCurrentPages?.() || []
    return currentPages.length <= 1
  })
  const [liteVisual, setLiteVisual] = useState(isLiteVisualMode)

  useDidShow(() => setActive(true))
  useDidHide(() => setActive(false))

  useEffect(() => {
    if (typeof window === 'undefined') return

    const updateVisualMode = () => setLiteVisual(isLiteVisualMode())

    window.addEventListener('hashchange', updateVisualMode)
    window.addEventListener('popstate', updateVisualMode)

    return () => {
      window.removeEventListener('hashchange', updateVisualMode)
      window.removeEventListener('popstate', updateVisualMode)
    }
  }, [])

  if (!active) {
    return null
  }

  const visibleParticles = liteVisual ? particles.slice(0, 8) : particles

  return (
    <View className={`immersive-backdrop immersive-backdrop-${variant}${liteVisual ? ' immersive-backdrop-lite' : ''}`}>
      <View className='immersive-depth-grid' />
      <View className='depth-stream' />
      <View className='depth-stream depth-stream-near' />
      <View className='immersive-depth-ring immersive-depth-ring-a' />
      <View className='immersive-depth-ring immersive-depth-ring-b' />
      <View className='immersive-light immersive-light-one' />
      <View className='immersive-light immersive-light-two' />
      <View className='immersive-orb'>
        <View className='immersive-orb-ring immersive-orb-ring-a' />
        <View className='immersive-orb-ring immersive-orb-ring-b' />
        <Text className='immersive-orb-mark'>¥</Text>
      </View>
      {visibleParticles.map(([left, top, size, animationDelay, animationDuration, extra], index) => {
        const style: CSSProperties = { left, top, width: size, height: size, animationDelay, animationDuration }

        return (
          <View
            className={extra ? 'immersive-particle immersive-particle-extra' : `immersive-particle immersive-particle-${index}`}
            key={`${variant}-${index}`}
            style={style}
          />
        )
      })}
    </View>
  )
}
