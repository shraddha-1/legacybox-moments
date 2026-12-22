import type { ButtonHTMLAttributes, Ref } from 'react'
import { Icon, type IconName } from './Icon'

/**
 * Pill buttons. Every button is at least 44px tall and wide (touch target).
 * The visible label stays short ("Hide"); pass `aria-label` ("Hide Opening presents")
 * when the same word appears many times on a page. The label always starts with
 * the visible text, so voice-control users can still say what they see.
 */
type Variant = 'primary' | 'secondary'

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  icon?: IconName
  ref?: Ref<HTMLButtonElement>
}

const base =
  'inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-2 rounded-full px-5 text-base font-semibold whitespace-nowrap transition-colors'
const variants: Record<Variant, string> = {
  primary: 'bg-ink text-white hover:bg-black active:bg-black',
  secondary: 'border border-line bg-white text-ink hover:bg-soft active:bg-soft',
}

export function Button({ variant = 'secondary', icon, className = '', children, type = 'button', ...rest }: Props) {
  return (
    <button type={type} className={`${base} ${variants[variant]} ${className}`} {...rest}>
      {icon && <Icon name={icon} size={22} />}
      {children}
    </button>
  )
}
