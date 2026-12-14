import type { ElementType, FC, HTMLAttributes } from 'react'

/** Tipos del componente TextType (React Bits, variante JS-CSS). */
export interface TextTypeProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
  text: string | string[]
  as?: ElementType
  typingSpeed?: number
  initialDelay?: number
  pauseDuration?: number
  deletingSpeed?: number
  deleteMode?: 'backspace' | 'select'
  loop?: boolean
  showCursor?: boolean
  hideCursorWhileTyping?: boolean
  cursorStyle?: 'character' | 'bar' | 'block' | 'underscore'
  cursorCharacter?: string
  cursorColor?: string
  cursorClassName?: string
  cursorBlinkDuration?: number
  cursorGlide?: boolean
  typeEffect?: 'none' | 'fade' | 'blur' | 'rise'
  mistakes?: number
  prefix?: string
  prefixColor?: string
  textColors?: string[]
  variableSpeed?: { min: number; max: number }
  onSentenceComplete?: (sentence: string, index: number) => void
  startOnVisible?: boolean
  reverseMode?: boolean
}

declare const TextType: FC<TextTypeProps>
export default TextType
