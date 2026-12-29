import { useState } from 'preact/hooks'
import { CLAIMS, THEMES } from '../../../content/storeLines'
import type { Store } from '../../../rules/types'
import { claimsOf, type PageProps, themeOf } from './parts'
import { Preview } from './Preview'

export function StorePage({ deps, store, act }: PageProps) {
  const [name, setName] = useState(store.name)
  const [headline, setHeadline] = useState(store.headline)
  const [problem, setProblem] = useState('')
  const change = (c: Partial<Pick<Store, 'name' | 'theme' | 'headline' | 'claims'>>) => {
    const r = act({ type: 'editStore', change: c })
    setProblem(r.ok ? '' : r.reason)
    if (r.ok) act({ type: 'flag', name: 'storePage' })
  }
  const said = claimsOf(store).map(c => c.id)
  return (
    <div class="editor">
      <form onSubmit={e => e.preventDefault()}>
        <h2>Your page</h2>
        <label class="field">Name <input name="name" maxLength={30} autocomplete="off" value={name} onInput={e => { setName(e.currentTarget.value); change({ name: e.currentTarget.value }) }} /></label>
        {problem && <p class="problem" role="alert">{problem}</p>}
        <label class="field">Headline <input name="headline" maxLength={60} autocomplete="off" value={headline} onInput={e => { setHeadline(e.currentTarget.value); change({ headline: e.currentTarget.value }) }} /></label>
        <h3>Look</h3>
        <div class="themes">{THEMES.map(t => <button type="button" key={t.id} aria-pressed={t.id === themeOf(store).id} onClick={() => change({ theme: t.id })}>{t.name}</button>)}</div>
        <h3>Things to say</h3>
        <p>More people buy. More people write to you later. The first one or two do most of the work.</p>
        <div class="claims">{CLAIMS.map(c => (
          <label key={c.id}><input type="checkbox" value={c.id} checked={said.includes(c.id)} onChange={() => change({ claims: said.includes(c.id) ? said.filter(x => x !== c.id) : [...said, c.id] })} /> {c.text.slice(0, -1)}</label>
        ))}</div>
      </form>
      <Preview store={store} deps={deps} />
    </div>
  )
}
