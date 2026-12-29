import './jijiji.css'
import { useState } from 'preact/hooks'
import { mountApp } from '../../appRoot'
import type { AppContext, AppDefinition } from '../../registry'
import { Browse } from './Browse'
import { Messages } from './Messages'
import { MyAds } from './MyAds'
import type { JijijiDeps, View } from './parts'
import { type Draft, newDraft, PostAd } from './PostAd'

export type { JijijiDeps } from './parts'

const unread = (s: AppContext['game']['state']) => s.threads.filter(t => t.unread).length

function App({ ctx, deps, view, id, go }: { ctx: AppContext; deps: JijijiDeps; view: View; id: string | undefined; go(view: View, id?: string): void }) {
  const [search, setSearch] = useState('')
  const [draft, setDraft] = useState<Draft>(newDraft)
  const n = unread(ctx.game.state)
  const page = { ctx, deps, go }
  return (
    <div class="jj">
      <header class="top">
        <button class="logo" aria-label="jijiji home" onClick={() => { setSearch(''); go('browse') }}>jijiji</button>
        <input name="search" type="search" placeholder="Search things near you" aria-label="Search" value={search}
          onInput={e => { setSearch(e.currentTarget.value); if (view !== 'browse') go('browse') }} />
        <button class={view === 'messages' ? 'tab on' : 'tab'} onClick={() => go('messages')}>Messages{n > 0 && <em>{n}</em>}</button>
        <button class={view === 'mine' ? 'tab on' : 'tab'} onClick={() => go('mine')}>My ads</button>
        <button class="go" onClick={() => go('post')}>Post an ad</button>
      </header>
      <div class="body">
        {view === 'browse' && <Browse {...page} search={search} />}
        {view === 'post' && <PostAd {...page} draft={draft} setDraft={setDraft} />}
        {view === 'messages' && <Messages {...page} id={id} />}
        {view === 'mine' && <MyAds {...page} posted={id} />}
      </div>
    </div>
  )
}

export const createJijiji = (deps: JijijiDeps): AppDefinition => ({
  id: 'jijiji', name: 'jijiji', icon: '🏷️', color: '#e6d3ff', size: { w: 860, h: 520 }, showIcon: true,
  unlocked: () => true,
  badge: unread,
  background(ctx) {
    ctx.game.on(e => {
      if (e.type !== 'threadOpened' && e.type !== 'messageReceived') return
      const t = ctx.game.state.threads.find(x => x.id === e.threadId)
      if (t) ctx.os.notify({ title: t.buyer.name, text: t.messages.at(-1)!.text, appId: 'jijiji', params: { view: 'messages', id: t.id } })
    })
  },
  mount(root, ctx) {
    let view = (ctx.params.view as View | undefined) ?? 'browse'
    let id = ctx.params.id as string | undefined
    const app = mountApp(root, ctx, () => <App ctx={ctx} deps={deps} view={view} id={id} go={go} />)
    function go(v: View, i?: string) { view = v; id = i; app.redraw() }
    ctx.onParams(p => go((p.view as View | undefined) ?? view, p.id))
    ctx.os.setTitle('jijiji: buy and sell nearby')
    return app.stop
  },
})
