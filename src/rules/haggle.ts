import { BUYER_NAMES } from '../content/buyers'
import { wholeDollars } from './money'
import type { Buyer, BuyerKind, Cents, Ctx, Listing } from './types'

/** A new interested person. `perceived` is what they believe the thing is worth. */
export function makeBuyer(ctx: Pick<Ctx, 'rng' | 'id'>, kind: BuyerKind, perceived: Cents): Buyer {
  const { rng, id } = ctx
  return {
    id: id('b'), name: rng.pick(BUYER_NAMES), kind,
    max: wholeDollars(perceived * rng.range(0.8, 1.15)),
    patience: kind === 'ordinary' ? rng.int(2, 3) : rng.int(3, 4),
    look: rng.int(0, 1_000_000),
  }
}

export function openingOffer({ rng }: Pick<Ctx, 'rng'>, buyer: Buyer, listing: Listing): Cents {
  const share = buyer.kind === 'ordinary' ? rng.range(0.75, 1) : rng.range(0.3, 0.5)
  return Math.min(buyer.max, Math.max(100, Math.round((listing.price * share) / 100) * 100))
}
