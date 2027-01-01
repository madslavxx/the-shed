import { useEffect, useState } from 'preact/hooks'
import { PRODUCTS } from '../../../content/products'
import type { Cents } from '../../../rules/types'
import { storeUnlocked } from '../../../rules/store'
import type { CartLine } from '../../../rules/supplier'
import type { AppContext } from '../../registry'

export type View = 'shop' | 'product' | 'cart' | 'orders'
export interface AliDeps { pictureOf(typeId: string): string | null }
export interface PageProps {
  ctx: AppContext
  deps: AliDeps
  cart: CartLine[]
  setCart(lines: CartLine[]): void
  go(view: View, productId?: string): void
}

/** 84 to 96, always the same for each thing and never the same as its neighbour. It says nothing about how good the thing is. */
export const percentOff = (id: string): number => 84 + ((PRODUCTS.findIndex(p => p.id === id) * 5 + 7) % 13)
/** A price nobody ever paid. */
export const wasPrice = (id: string, now: Cents): Cents => Math.round(now / (1 - percentOff(id) / 100))
/** Real minutes, because their sale has nothing to do with your day. It ends every five minutes, for ever. */
export function countdown(ms: number): string {
  const left = 299 - (Math.floor(ms / 1000) % 300)
  return `0${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`
}
export function Countdown() {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t) }, [])
  return <b role="timer" class="timer">{countdown(now)}</b>
}
export const Shot = ({ deps, id, name }: { deps: AliDeps; id: string; name: string }) => {
  const image = deps.pictureOf(id)
  return <span class="shot">{image && <img src={image} alt={name} draggable={false} />}</span>
}
/** The two businesses are easy to mix up. */
export const WhatItIsFor = ({ ctx }: { ctx: AppContext }) => <p class="for">It comes to your shed. You sell it yourself, on jijiji.{storeUnlocked(ctx.game.state) && ' A Shoplift-ify store does not need any.'}</p>
export const pieces = (n: number) => (n === 1 ? '1 piece' : `${n} pieces`)
