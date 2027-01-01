import { useState } from 'preact/hooks'
import { product } from '../../../content/products'
import { T } from '../../../content/tuning'
import { whenLabel } from '../../../rules/clock'
import { parsePrice } from '../../../rules/listings'
import { money } from '../../../rules/money'
import { adsLeftToday, adsRunning } from '../../../rules/store'
import { buzz, unitCost } from '../../../rules/supplier'
import { BUZZ, type PageProps } from './parts'

export function Ads({ ctx, store, act }: PageProps) {
  const [amount, setAmount] = useState('10')
  const [problem, setProblem] = useState('')
  const s = ctx.game.state
  const left = adsLeftToday(s)
  const until = adsRunning(s)
  const live = store.ads.filter(a => a.at + T.ADS_RUN > s.now).reduce((sum, a) => sum + a.spent, 0)
  const cents = parsePrice(amount)
  const each = store.productId && store.price ? store.price - unitCost(store.productId) : null
  const need = each && cents ? Math.ceil(cents / each) : 0
  const buy = (e: Event) => {
    e.preventDefault()
    const r = cents === null ? { ok: false as const, reason: 'That is not an amount.' } : act({ type: 'buyAds', amount: cents })
    setProblem(r.ok ? '' : r.reason)
  }
  return (
    <div class="ads">
      <h2>Ads</h2>
      <p>Without ads nobody comes. With ads, people who were looking at something else come.</p>
      <p class="live">{until ? `You have ${money(live)} of ads, running until ${whenLabel(s.now, until)}.` : 'No ads are running.'}</p>
      {store.productId && <p>{product(store.productId).listedAs}: {BUZZ[buzz(s, store.productId)].toLowerCase()}.{buzz(s, store.productId) === 'quiet' && ' Ads for it would mostly be wasted this week.'}</p>}
      <form onSubmit={buy}>
        <div class="amounts">{[500, 1000, 2500, 5000, 10_000].map(n => <button type="button" key={n} aria-pressed={parsePrice(amount) === n} onClick={() => { setAmount(String(n / 100)); setProblem('') }}>{money(n)}</button>)}</div>
        <label class="field">Or your own amount <span>$<input name="amount" inputMode="decimal" autocomplete="off" value={amount} onInput={e => { setAmount(e.currentTarget.value); setProblem('') }} /></span></label>
        {each !== null && cents !== null && <p class={each <= 0 ? 'bad' : ''}>{each > 0 ? `You keep ${money(each)} from each sale, so these ads need ${need} ${need === 1 ? 'sale' : 'sales'} to pay for themselves.` : 'You lose money on every sale, so more ads only lose it faster. Raise the price.'}</p>}
        {problem && <p class="problem" role="alert">{problem}</p>}
        <button class="main">Buy the ads</button>
        <p>They would run until {whenLabel(s.now, s.now + T.ADS_RUN)}, even while you sleep. {left ? `You can buy ${money(left)} more today.` : 'You have bought all you can today. More after 6 AM.'} You have {money(s.cash)}.</p>
      </form>
    </div>
  )
}
