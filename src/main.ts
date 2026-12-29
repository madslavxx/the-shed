import './ui/base.css'
import './ui/fonts'
import { play } from './play'

const canvas = document.querySelector<HTMLCanvasElement>('#view')!
const ui = document.querySelector<HTMLElement>('#ui')!
const proof = new URLSearchParams(location.search).get('proof') ?? (import.meta.env.VITE_PROOF ? 'embed' : null)

if (proof === 'street') void import('./proof/street').then(m => m.streetProof(canvas, ui))
else if (proof === 'switch') void import('./proof/switch').then(m => m.switchProof(canvas, ui))
else if (proof === 'embed') void import('./proof/embed').then(m => m.embedProof(ui))
else {
  const session = play(canvas, ui)
  if (import.meta.env.DEV) Object.assign(window, { __shed: session })
}
