import { Icon } from '../components/Icon'
import { library } from '../data/library'

export function Family() {
  const people = [{ name: library.orderedBy, relation: 'Ordered the tapes' }, ...library.invited]
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{library.family}</h1>
      <p className="mt-2 text-lg text-muted">People who can watch these tapes</p>
      <ul className="mt-6 flex flex-col gap-3">
        {people.map((p) => (
          <li key={p.name} className="flex items-center gap-4 rounded-2xl border border-line bg-white p-4">
            <span className="grid size-12 place-items-center rounded-full bg-soft text-muted">
              <Icon name="person" size={28} />
            </span>
            <div>
              <p className="text-lg font-semibold">{p.name}</p>
              <p className="text-base text-muted">{p.relation}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
