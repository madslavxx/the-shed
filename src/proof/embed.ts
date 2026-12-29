/** Checks what a browser game is allowed to do on the page that hosts it. */
export function embedProof(ui: HTMLElement) {
  const label = import.meta.env.VITE_LABEL ?? 'local'
  ui.style.cssText = 'position:absolute;z-index:1;overflow:auto;pointer-events:auto;user-select:text;padding:24px;background:#fff;height:100vh;box-sizing:border-box'
  ui.innerHTML = `<h1 style="margin:0 0 12px">The Shed: test build <span id="label"></span></h1>
    <ul id="checks" style="list-style:none;padding:0;font-size:20px"></ul>
    <button class="btn" id="mouse">Test mouse capture</button> <button class="btn plain" id="file">Test saving a file</button>
    <p>Also try: <a href="?proof=street">the street</a>, <a href="?proof=switch">the computer</a></p>`
  ui.querySelector('#label')!.textContent = label
  const list = ui.querySelector('#checks')!
  const report = (id: string, name: string, state: 'pass' | 'fail' | 'waiting', detail = '') => {
    let li = list.querySelector<HTMLLIElement>(`#${id}`)
    if (!li) { li = document.createElement('li'); li.id = id; list.append(li) }
    li.dataset.state = state
    li.textContent = `${{ pass: 'PASS', fail: 'FAIL', waiting: '...' }[state]}  ${name}${detail ? `: ${detail}` : ''}`
  }

  report('webgl', '3D graphics (WebGL 2)', document.createElement('canvas').getContext('webgl2') ? 'pass' : 'fail')
  try {
    const before = localStorage.getItem('the-shed/proof')
    report('previous', 'Reading an earlier save', before ? 'pass' : 'waiting', before ? `written by ${before}` : 'nothing yet, reload the page to check')
    localStorage.setItem('the-shed/proof', `${label} at ${new Date().toLocaleTimeString()}`)
    report('storage', 'Saving in the browser', localStorage.getItem('the-shed/proof')?.startsWith(label) ? 'pass' : 'fail')
  } catch (e) { report('storage', 'Saving in the browser', 'fail', String(e)) }
  report('size', 'Game area', 'pass', `${innerWidth} x ${innerHeight}, ${window.top === window ? 'own page' : 'inside a frame'}, ${location.origin}`)
  report('mouse-result', 'Mouse capture', 'waiting', 'press the button, then Esc')
  report('file-result', 'Saving a file', 'waiting', 'press the button and see if a file appears')

  ui.querySelector<HTMLElement>('#mouse')!.onclick = async e => {
    try {
      await (e.currentTarget as HTMLElement).requestPointerLock()
      setTimeout(() => report('mouse-result', 'Mouse capture', document.pointerLockElement ? 'pass' : 'fail', 'press Esc to get it back'), 100)
    } catch (err) { report('mouse-result', 'Mouse capture', 'fail', String(err)) }
  }
  ui.querySelector<HTMLElement>('#file')!.onclick = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob(['It works.'], { type: 'text/plain' }))
    a.download = 'the-shed-test.txt'
    a.click()
    report('file-result', 'Saving a file', 'pass', 'if you can see the-shed-test.txt in your downloads')
  }
}
