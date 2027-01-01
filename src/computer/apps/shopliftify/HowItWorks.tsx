/** Shown the first time, and whenever somebody asks. */
export const HowItWorks = ({ done }: { done(): void }) => (
  <section class="how" aria-label="How your store works">
    <h3>How your store works</h3>
    <ol>
      <li><b>You do not buy any stock.</b> Boxes from AliExcess have nothing to do with this.</li>
      <li><b>A stranger orders, and the factory sends it.</b> Say they pay $25 and the factory takes $10. You keep $15.</li>
      <li><b>Ads bring the strangers.</b> You pay for ads even if nobody buys, so sell something people are asking about.</li>
      <li><b>Your money comes at 6 the next morning.</b> A day or two later, some of them want it back.</li>
    </ol>
    <p>Got a box in the shed? That is the other business. Sell those yourself, on jijiji.</p>
    <button class="main" onClick={done}>Got it</button>
  </section>
)
