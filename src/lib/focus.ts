/**
 * Move focus to an element that may not exist yet (it is about to be rendered
 * by a state change). Elements opt in with data-focus-id="…". Tries for about
 * half a second, then gives up quietly.
 */
export function focusSoon(id: string, tries = 10) {
  const el = document.querySelector<HTMLElement>(`[data-focus-id="${id}"]`)
  if (el) el.focus()
  else if (tries > 0) setTimeout(() => focusSoon(id, tries - 1), 50)
}
