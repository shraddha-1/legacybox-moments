import { Link } from 'react-router-dom'
import { Icon } from './Icon'

export function BackLink({ to, children }: { to: string; children: string }) {
  return (
    <Link
      to={to}
      className="inline-flex min-h-11 items-center gap-2 text-lg font-semibold text-accent underline underline-offset-4"
    >
      <Icon name="arrow_back" size={24} />
      {children}
    </Link>
  )
}
