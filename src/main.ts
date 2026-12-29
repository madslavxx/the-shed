import './ui/base.css'

const canvas = document.querySelector<HTMLCanvasElement>('#view')!
const ui = document.querySelector<HTMLElement>('#ui')!
const proof = new URLSearchParams(location.search).get('proof')

if (proof === 'street') void import('./proof/street').then(m => m.streetProof(canvas, ui))
else ui.textContent = 'The Shed'
