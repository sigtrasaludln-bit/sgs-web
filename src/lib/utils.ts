import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

/** Une clases de Tailwind: las del que llama (className) pisan a las de por defecto. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
