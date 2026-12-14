import type { CSSProperties, FC, ReactNode } from 'react'

/** Tipos del componente LogoLoop (React Bits, variante JS-CSS). */
export type LogoItem =
  | { src: string; alt?: string; title?: string; href?: string; srcSet?: string; sizes?: string; width?: number; height?: number; hoverColor?: string }
  | { node: ReactNode; title?: string; ariaLabel?: string; href?: string; hoverColor?: string }

export interface LogoLoopProps {
  logos: LogoItem[]
  speed?: number
  direction?: 'left' | 'right' | 'up' | 'down'
  width?: number | string
  logoHeight?: number
  gap?: number
  pauseOnHover?: boolean
  hoverSpeed?: number
  fadeOut?: boolean
  fadeOutWidth?: number
  scaleOnHover?: boolean
  layout?: 'line' | 'arc' | 'wave' | 'orbit'
  bend?: number
  focus?: number
  magnify?: number
  tiltX?: number
  tiltY?: number
  step?: boolean
  muted?: number
  labels?: 'none' | 'inline' | 'below' | 'hover'
  draggable?: boolean
  scrollBoost?: number
  intro?: boolean
  renderItem?: (item: LogoItem, key: string) => ReactNode
  ariaLabel?: string
  className?: string
  style?: CSSProperties
}

declare const LogoLoop: FC<LogoLoopProps>
export default LogoLoop
