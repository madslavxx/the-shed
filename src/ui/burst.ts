/** A big comic word across the screen, gone in a moment. */
export function showBurst(text: string, mood: 'good' | 'bad' = 'good'): void {
  const root = document.querySelector('#ui')
  if (!root) return
  root.querySelector('.burst')?.remove()
  const el = document.createElement('div')
  el.className = `burst ${mood}`
  el.setAttribute('aria-hidden', 'true')
  el.appendChild(document.createElement('span')).textContent = text
  root.append(el)
  setTimeout(() => el.remove(), 1500)
}
