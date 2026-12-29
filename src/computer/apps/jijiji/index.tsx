import './jijiji.css'
import { useState } from 'preact/hooks'
import { mountApp } from '../../appRoot'
import { nameOf } from '../../../content/itemTypes'
import { money } from '../../../rules/money'
import { orderStatus } from '../../../rules/shipping'
import type { AppContext, AppDefinition } from '../../registry'
import { Browse } from './Browse'
import { Messages } from './Messages'
import { MyAds } from './MyAds'
import { Orders } from './Orders'
import type { JijijiDeps, View } from './parts'
import { type Draft, newDraft, PostAd } from './PostAd'

export type { JijijiDeps } from './parts'

type State = AppContext['game']['state']
const unread = (s: State) => s.threads.filter(t => t.unread).length + s.purchases.filter(p => p.unread).length
const toPost = (s: State) => s.orders.filter(o => o.state === 'ordered').length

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
        {ctx.game.state.orders.length > 0 && <button class={view === 'orders' ? 'tab on' : 'tab'} onClick={() => go('orders')}>Orders{toPost(ctx.game.state) > 0 && <em>{toPost(ctx.game.state)}</em>}</button>}
        <button class="go" onClick={() => go('post')}>Post an ad</button>
      </header>
      <div class="body">
        {view === 'browse' && <Browse {...page} search={search} />}
        {view === 'post' && <PostAd {...page} draft={draft} setDraft={setDraft} />}
        {view === 'messages' && <Messages {...page} id={id} />}
        {view === 'mine' && <MyAds {...page} posted={id} />}
        {view === 'orders' && <Orders {...page} />}
      </div>
    </div>
  )
}

export const createJijiji = (deps: JijijiDeps): AppDefinition => ({
  id: 'jijiji', name: 'jijiji', icon: '🏷️', color: '#e6d3ff', size: { w: 860, h: 520 }, showIcon: true,
  unlocked: () => true,
  badge: s => unread(s) + toPost(s),
  background(ctx) {
    ctx.game.on(e => {
      const s = ctx.game.state
      if (e.type === 'sellerAnswered') {
        const p = s.purchases.find(x => x.id === e.purchaseId)
        if (p) ctx.os.notify({ title: p.seller, text: p.messages.at(-1)!.text, appId: 'jijiji', params: { view: 'messages', id: p.id } })
        return
      }
      if (e.type === 'orderPlaced' || e.type === 'orderPaid' || e.type === 'orderRefunded' || e.type === 'orderCancelled') {
        const o = s.orders.find(x => x.id === e.orderId)
        if (!o) return
        const item = nameOf(o.typeId)
        const [title, text] = {
          orderPlaced: [`${o.buyer} ordered the ${item}`, orderStatus(s, o)],
          orderPaid: [`${money(o.price)} for the ${item}`, `${o.buyer} got it. The money is yours.`],
          orderRefunded: [`${o.buyer} sent it back`, `The ad lied. ${money(o.price)} has gone back to them.`],
          orderCancelled: [`${o.buyer} gave up`, `You never posted the ${item}. Your ad is back up.`],
        }[e.type] as [string, string]
        ctx.os.notify({ title, text, appId: 'jijiji', params: { view: 'orders' } })
        return
      }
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
