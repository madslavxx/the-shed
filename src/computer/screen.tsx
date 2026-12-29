/** The monitor that fills the view while you use the computer. Its contents stay alive when it is closed. */
export function createComputerScreen(root: HTMLElement) {
  const monitor = document.createElement('div')
  monitor.className = 'monitor'
  monitor.innerHTML = `<div class="bezel"><div class="glass"></div>
    <div class="chin"><span class="lamp"></span>GOODENUF 3000</div></div><div class="leave">Esc to stand up</div>`
  const glass = monitor.querySelector<HTMLElement>('.glass')!
  monitor.inert = true
  root.append(monitor)
  const settle = () => new Promise<void>(done => setTimeout(done, 170))

  return {
    glass,
    open(content: HTMLElement): Promise<void> {
      if (glass.firstChild !== content) glass.replaceChildren(content)
      monitor.inert = false
      monitor.classList.add('on')
      return settle()
    },
    close(): Promise<void> {
      if (monitor.contains(document.activeElement)) (document.activeElement as HTMLElement).blur()
      monitor.inert = true
      monitor.classList.remove('on')
      return settle()
    },
  }
}
