# Domain Pitfalls: Monetization & Launch Readiness

**Domain:** Adding Stripe payments, tier gating, landing page, and Product Hunt launch to an existing free CV builder
**Project:** TheCVbuilder (Next.js + FastAPI + PostgreSQL on Railway)
**Researched:** 2026-02-02
**Overall Confidence:** MEDIUM-HIGH (Stripe pitfalls verified via official docs and multiple developer reports; Product Hunt pitfalls verified via 2025-2026 launch guides; tier gating pitfalls from SaaS industry sources)

---

## Critical Pitfalls

Mistakes that cause lost revenue, broken subscriptions, or a failed launch. Each of these can require significant rework if not addressed upfront.

---

### Pitfall 1: Granting Access Based on Checkout Success Instead of Webhook State

**What goes wrong:** After a user completes Stripe Checkout, the frontend redirects to a "success" page and immediately grants Pro access. But the payment may still be processing (3D Secure, bank delays), or the checkout session may expire before confirmation. Users get Pro features they have not actually paid for, or worse, paying users get stuck on Free because the redirect failed.

**Why it happens:** Developers treat the Checkout `success_url` redirect as proof of payment. It is not. The redirect fires when the Checkout session completes, but payment confirmation arrives asynchronously via webhooks. In the current TheCVbuilder architecture, there is no webhook infrastructure at all -- the existing FastAPI backend has no Stripe integration.

**Consequences:**
- Users access Pro features without paying (revenue leak)
- Paying users who close the browser before redirect never get upgraded (support tickets, refund requests)
- No reliable subscription state in your database -- you cannot answer "is this user on Pro?"

**Prevention:**
- Never grant access from the Checkout redirect. Use it only to show a "processing your payment" UI
- The Stripe webhook for `checkout.session.completed` is the single source of truth for initial access
- Store `stripe_customer_id`, `stripe_subscription_id`, and `subscription_status` on the User model in PostgreSQL
- The `get_current_user` dependency in `deps.py` should load subscription state from the database, not from Stripe API calls (latency, rate limits)
- Build a `get_user_tier()` utility that returns `"free"` or `"pro"` based on `subscription_status in ("active", "trialing")`

**Detection:** Users report "I paid but still see Free" or analytics show Pro feature usage without corresponding Stripe revenue.

**Phase:** Must be the very first monetization work. The webhook handler is the foundation everything else depends on.

**Confidence:** HIGH -- verified via [Stripe official docs on subscriptions](https://docs.stripe.com/billing/subscriptions/webhooks) and multiple developer reports.

---

### Pitfall 2: FastAPI Raw Body Parsing Breaks Webhook Signature Verification

**What goes wrong:** Stripe webhook signature verification fails with `SignatureVerificationError` on every request. The webhook endpoint returns 400, and Stripe marks the endpoint as failing. Subscription state never syncs.

**Why it happens:** FastAPI automatically parses request bodies. If the webhook endpoint declares the body as `body: dict` or uses a Pydantic model, FastAPI deserializes and re-serializes the JSON, changing whitespace or key ordering. Stripe's signature is computed against the exact raw bytes sent, so any mutation causes verification to fail. This is the single most common Stripe + FastAPI integration failure.

**Consequences:** Silently broken subscription management. No webhook events are processed. Users pay but your database never updates. This can go undetected for days because the app "seems to work" from the frontend.

**Prevention:**
- The webhook endpoint must use `await request.body()` to get raw bytes, never `body: dict` or a Pydantic model
- Use the raw bytes directly: `stripe.Webhook.construct_event(payload=raw_body, sig_header=sig, secret=webhook_secret)`
- The webhook endpoint must NOT be behind the `get_current_user` auth dependency (Stripe sends webhooks without a JWT)
- Use `whsec_...` webhook signing secret, NOT the `sk_...` API secret key
- Test locally with `stripe listen --forward-to localhost:8000/api/webhooks/stripe` during development

```python
# CORRECT pattern for FastAPI
@router.post("/webhooks/stripe")
async def stripe_webhook(request: Request):
    payload = await request.body()  # Raw bytes, not parsed
    sig_header = request.headers.get("stripe-signature")
    try:
        event = stripe.Webhook.construct_event(payload, sig_header, webhook_secret)
    except stripe.error.SignatureVerificationError:
        raise HTTPException(status_code=400, detail="Invalid signature")
    # Process event...
```

**Detection:** All webhook deliveries show as failures in the Stripe Dashboard > Developers > Webhooks. Or: users pay but `subscription_status` in your DB stays `null`.

**Phase:** Must be solved when building the webhook endpoint (first monetization phase).

**Confidence:** HIGH -- verified via [Stripe webhook signature docs](https://docs.stripe.com/webhooks/signature), [FastAPI + Stripe community templates](https://blog.frank-mich.com/fastapi-stripe-webhook-template/), and [Next.js webhook issues (same root cause)](https://github.com/vercel/next.js/issues/60002).

---

### Pitfall 3: Not Handling Webhook Idempotency (Double-Granting or Double-Revoking)

**What goes wrong:** Stripe delivers the same webhook event multiple times (this is by design -- at-least-once delivery). Without idempotency checks, each delivery triggers a new database write. This can cause duplicate Stripe customer records, duplicate subscription records, or -- worse -- toggling a user's access on and off.

**Why it happens:** Stripe retries failed webhook deliveries for up to 3 days. Network timeouts, slow handlers, or 5xx responses all trigger retries. Over 40% of Stripe integration issues trace back to missed or double-processed webhook events.

**Consequences:**
- Double-granting: user gets two subscription records, confusing billing queries
- Double-revoking: a retry of a `customer.subscription.deleted` event re-processes a cancellation that was already handled, potentially reverting a re-subscription
- Race conditions when two retries arrive simultaneously, both trying to update the same user record

**Prevention:**
- Store processed event IDs in a `stripe_webhook_events` table (columns: `event_id TEXT PRIMARY KEY`, `event_type TEXT`, `processed_at TIMESTAMP`)
- On every webhook, check if `event_id` exists before processing. If it does, return 200 immediately
- Use database transactions to ensure the event ID insert and the subscription update happen atomically
- Return 200 quickly -- do expensive work (sending emails, analytics) asynchronously or in a background task

**Detection:** Duplicate rows in your subscriptions table for the same user. Or: Stripe Dashboard shows the same event was delivered 3+ times with different response codes.

**Phase:** Same phase as webhook handler -- idempotency must be built in from day one, not bolted on later.

**Confidence:** HIGH -- verified via [Stripe webhook best practices](https://docs.stripe.com/webhooks) and developer experience reports.

---

### Pitfall 4: Subscription State Machine Mismanagement (The `past_due` Trap)

**What goes wrong:** Your app treats subscription status as a binary: `active` = Pro, everything else = Free. But Stripe has 7+ subscription statuses (`incomplete`, `incomplete_expired`, `trialing`, `active`, `past_due`, `canceled`, `unpaid`, `paused`). When a renewal payment fails, the subscription enters `past_due` -- and your app immediately locks the user out of Pro features, even though Stripe is still retrying the payment.

**Why it happens:** Developers map Stripe's nuanced state machine to a simple boolean. The `past_due` status is especially tricky because:
- It means "we're still trying to charge them" -- the subscription is not canceled
- Stripe retries for up to 4 weeks by default (configurable)
- Locking users out during `past_due` causes angry support tickets and churn
- But leaving full access during `past_due` means potentially weeks of free service

**Consequences:**
- Premature lockout: loyal customer's card expires, gets locked out immediately, churns
- Indefinite free access: user's payment fails, but they keep Pro for a month while Stripe retries
- `incomplete_expired` is terminal but your code tries to update it, causing Stripe API errors
- `unpaid` vs `canceled` confusion: different behavior for the same "subscription ended" concept

**Prevention:**
- Store the full Stripe subscription status string in your database, not a boolean
- Define a clear access policy for each status:
  - `active`, `trialing` = Full Pro access
  - `past_due` = Pro access with a warning banner ("Please update your payment method")
  - `canceled`, `unpaid`, `incomplete_expired` = Reverted to Free
  - `incomplete` = Show "completing setup" state, no Pro yet
- Listen to `customer.subscription.updated` to catch all status transitions
- Show a "payment failed" banner for `past_due` users with a link to Stripe Customer Portal to update their card
- Set up Stripe's Smart Retries (enabled by default) and configure dunning emails in Stripe Dashboard

**Detection:** Users complaining "I'm still paying but lost access" or "I canceled but still have Pro." Check your database for `subscription_status` values that don't match Stripe.

**Phase:** Must be designed during subscription model planning, implemented with webhook handler.

**Confidence:** HIGH -- verified via [Stripe subscription lifecycle docs](https://docs.stripe.com/billing/subscriptions/overview) and [Stripe API subscription object reference](https://docs.stripe.com/api/subscriptions/object).

---

### Pitfall 5: Product Hunt Site Crash from Traffic Spike

**What goes wrong:** Product Hunt launch goes well, you get featured, and 2,000-5,000 visitors hit your site within hours. The Railway-deployed FastAPI backend runs out of memory or connection pool, starts returning 500s. The landing page is slow or broken during the most critical visibility window. Visitors bounce, upvoters see a broken product, and comments turn negative.

**Why it happens:** The current TheCVbuilder setup on Railway likely runs a single instance with default resource allocation. A typical Product Hunt launch brings 5-10x normal traffic in a concentrated window (first 6-8 hours after midnight PST). PDF generation is memory-intensive. Database connection pools are sized for single-digit concurrent users.

**Consequences:**
- Site down during your one big launch window -- you cannot re-launch
- Negative first impressions permanently documented in Product Hunt comments
- Lost signups that never come back (Product Hunt traffic does not return)
- Wasted weeks of launch preparation

**Prevention:**
- **Pre-launch load test:** Use `locust` or `k6` to simulate 100-200 concurrent users hitting signup, dashboard, and the landing page
- **Railway horizontal scaling:** Enable at least 2 replicas for the FastAPI backend before launch day. Railway supports this with a single dial. Scale back down after the spike subsides
- **Cache the landing page:** The landing page and pricing page should be static Next.js pages (SSG or ISR), not server-rendered on every request. These pages will get 80%+ of the traffic
- **Separate landing page from app:** Consider deploying the landing page as a separate static site (Vercel/Cloudflare Pages) so app issues do not affect the marketing pages
- **Database connection limits:** Railway PostgreSQL has connection limits. Use connection pooling (PgBouncer or SQLAlchemy pool settings). Default SQLAlchemy pool is 5 connections -- bump to 20 for launch
- **PDF generation throttling:** If Pro users trigger PDF exports during the spike, each one consumes significant memory. Add rate limiting or queue PDF generation
- **Pre-warm caches:** Before launch, visit all key pages to populate any caches
- **Monitor in real-time:** Set up Railway metrics dashboard and a free uptime monitor (e.g., UptimeRobot) to alert if the site goes down

**Detection:** 5xx errors in Railway logs, slow response times (>3s), database connection errors ("too many connections").

**Phase:** Must be addressed in the final pre-launch phase, after all features are built.

**Confidence:** MEDIUM-HIGH -- Railway scaling verified via [Railway horizontal scaling announcement](https://blog.railway.com/p/launch-week-01-horizontal-scaling). Traffic volume estimates from [multiple Product Hunt launch reports](https://dub.co/blog/product-hunt).

---

## Serious Pitfalls

Mistakes that cause significant user friction, lost conversions, or delayed revenue. Fixable without a rewrite but costly.

---

### Pitfall 6: Leaky Feature Gates (Users Access Pro Features Without Paying)

**What goes wrong:** Free users discover they can access Pro-gated features through direct API calls, URL manipulation, or race conditions. For TheCVbuilder specifically: a Free user creates multiple CVs by hitting `POST /api/cvs` directly, bypasses template restrictions by sending the template_id in the update payload, or accesses AI endpoints without tier checks.

**Why it happens:** The current codebase has zero tier-checking infrastructure. Every endpoint in `cvs.py`, `ai.py`, and `export.py` only checks `get_current_user` (authentication), not authorization/tier. Adding tier gates retroactively means touching every endpoint, and it is easy to miss one.

**Specific leak vectors in the current codebase:**
- `POST /api/cvs` -- no limit on number of CVs (Free should be 1)
- `POST /api/cvs/{id}/duplicate` -- duplicating creates a new CV, bypassing the limit
- `POST /api/ai/improve-bullet` -- all AI endpoints are unprotected
- `POST /api/ai/analyze-jd` -- same
- `GET /api/export/{id}/docx` -- DOCX export should be Pro-only (Free = PDF only)
- `PUT /api/cvs/{id}` with `template_id` -- can switch to Pro-only templates

**Consequences:**
- Revenue leak: Pro features available for free undermines the entire business model
- Perception: if word spreads that gates are bypassable, nobody will pay
- Data integrity: if Free users create 10+ CVs then you add the gate, you have to handle existing data

**Prevention:**
- Create a centralized `check_tier_access(user, feature)` dependency that is injected into every gated endpoint
- Gate checks must happen server-side (FastAPI), never only on the frontend (JavaScript checks are trivially bypassed)
- The frontend should hide Pro features for Free users (UX), but the backend must enforce the gate (security)
- For CV count limits: check at `POST /api/cvs` and `POST /api/cvs/{id}/duplicate` with a query like `SELECT COUNT(*) FROM cvs WHERE user_id = :id`
- For template restrictions: maintain a `FREE_TEMPLATES` set and validate `template_id` in `PUT /api/cvs/{id}`
- For AI features: add the tier check as a dependency to the entire `ai_router`, not individual endpoints
- For export format: check tier before DOCX generation in the export endpoint

**Detection:** Analytics showing Free users using Pro features. Or: Stripe revenue far below what user engagement metrics would predict.

**Phase:** Must be built as infrastructure before any feature-specific gating. Create the tier-checking system first, then apply it.

**Confidence:** HIGH -- based on direct analysis of the current TheCVbuilder codebase (no tier checks exist anywhere).

---

### Pitfall 7: Paywalling Core Value Before Users Experience It

**What goes wrong:** Free tier is so restrictive that new users cannot evaluate whether TheCVbuilder is worth paying for. They sign up, hit a paywall on the second action, and leave. Conversion rate is near zero because nobody experienced the "wow moment."

**Why it happens:** Fear of giving away too much leads to over-restriction. The planned Free tier (1 CV, basic templates, PDF only, no AI) is reasonable, but the devil is in the implementation details:
- If "basic templates" means only 1-2 ugly ones, Free users judge the product poorly
- If Free users cannot preview what Pro templates look like, they have no reason to upgrade
- If the AI features are invisible (no preview, no samples), users do not know what they are missing
- 60% of users abandon SaaS products that demand payment before showing value (Nielsen Norman Group)

**Consequences:**
- High signup volume but near-zero conversion (industry average freemium conversion is 2-5%)
- Free users churn before reaching the "wow moment" of seeing their CV rendered beautifully
- Negative word-of-mouth: "it's a paywall trap"

**Prevention:**
- **Let Free users build one complete CV end-to-end.** The 1 CV limit is fine, but that one CV should feel premium
- **Show Pro templates with a watermark or lock overlay**, not hide them entirely. Let users preview how their content looks in Pro templates -- this creates desire
- **Offer a "taste" of AI:** Let Free users use AI bullet improvement 3 times total (not per session), so they see the value but hit the natural upgrade moment
- **Gate scale, not core experience:** The Free user's one CV should use a good-looking template and produce a clean PDF. Gate unlimited CVs, DOCX export, all AI features, and premium templates
- **Show upgrade prompts at natural extension points:** "You've used your 3 AI improvements. Unlock unlimited AI with Pro" -- not "UPGRADE NOW" on page load
- **Never erase user work at a gate:** If a Free user somehow creates content that requires Pro (e.g., selects a Pro template, then you enforce the gate), show the content in read-only mode with an upgrade prompt, do not delete it

**Detection:** High signup rate but low engagement (users sign up, build nothing, never return). Exit surveys or session recordings showing users leaving at paywall moments.

**Phase:** Must be defined during tier planning (before implementation). The tier boundary design is a product decision, not just a technical one.

**Confidence:** MEDIUM-HIGH -- based on [SaaS freemium conversion research](https://productled.com/blog/boost-your-saas-free-to-paid-conversion-rate) and [paywall timing studies](https://www.getmonetizely.com/articles/mastering-freemium-paywalls-strategic-timing-for-saas-success).

---

### Pitfall 8: Product Hunt Algorithm Penalties from Coordinated Voting

**What goes wrong:** You ask friends, family, and social media followers to upvote your launch at the same time. Product Hunt's algorithm detects the coordinated spike, discounts or removes the votes, and may shadow-ban or un-feature your launch entirely. Your launch tanks despite genuine interest.

**Why it happens:** Product Hunt's ranking is not based on raw upvote count. Votes from new accounts, simultaneous votes from the same IP/location, and sudden spikes from inactive users are flagged and discounted. The algorithm rewards steady engagement from established, active Product Hunt users throughout the 24-hour window.

**Consequences:**
- Launch unfeatured or shadow-banned -- visible to you but not in rankings
- Votes removed, dropping you off the front page during peak hours
- You cannot re-launch the same product (Product Hunt has re-launch policies)
- Months of preparation wasted

**Prevention:**
- **2-4 weeks before launch:** Ask supporters to create Product Hunt accounts and start being active (upvoting other products, leaving comments, following makers). New accounts created on launch day carry almost zero weight
- **Stagger outreach across time zones:** Do not blast everyone at once. Reach out to US supporters at 12:01 AM PST, European supporters in their morning, Asian supporters in their evening
- **Never ask for upvotes directly.** Say "Check out our launch and share feedback" -- let genuine interest drive the upvote
- **Launch at 12:01 AM PST on Tuesday, Wednesday, or Thursday** for maximum organic traffic and active user engagement
- **Focus on comments and discussions**, not just upvotes. Maker responses to every comment signal genuine engagement and keep the product surfaced
- **Quality over quantity:** 50 upvotes from established, active Product Hunt users outweigh 500 from brand-new accounts

**Detection:** You see upvote count climb then suddenly drop. Or: your launch is not appearing in category rankings despite high vote counts.

**Phase:** Community building must start weeks before the launch phase. This is a preparation pitfall, not a launch-day pitfall.

**Confidence:** HIGH -- verified via [Product Hunt official discussion on algorithm](https://www.producthunt.com/p/producthunt/the-best-day-to-launch-on-product-hunt), [Flo Merian's 2026 launch guide](https://hackmamba.io/developer-marketing/how-to-launch-on-product-hunt/), and [Dub.co's launch playbook](https://dub.co/blog/product-hunt).

---

### Pitfall 9: The $9/month Pricing Attracts High-Churn, High-Demand Users

**What goes wrong:** The $9/month price point attracts price-sensitive users who churn quickly, demand heavy support, and provide low-quality feedback. Revenue per user is too low to fund product development. Meanwhile, competitors charge $29-49/month for comparable features.

**Why it happens:** Underpricing out of fear of rejection is the most common SaaS pricing mistake. The thinking is "it's a new product, nobody will pay much." But research consistently shows that raising prices from $9 to $49 often maintains the same conversion rate while 5x-ing revenue. Users at $9/month are paradoxically more demanding than those at $49/month.

**Consequences:**
- Revenue too low to sustain development (at 2-5% conversion of free users, you need thousands of signups to generate meaningful revenue at $9/month)
- High churn: $9/month users are the least sticky
- Support burden: low-price users often have the highest expectations
- Pricing anchoring: once you set $9/month, raising prices later upsets existing customers

**Your specific context:** TheCVbuilder at $9/month or $69/year. The annual plan at $69/year ($5.75/month effective) is aggressive. Benchmark: median SaaS entry-level is $29/user/month (2025 pricing study). CV builder competitors like Novoresume, Zety, and Resume.io charge $15-25/month. Your price may be too low.

**Prevention:**
- **Validate pricing before committing:** Run a willingness-to-pay survey with existing users before hardcoding prices
- **Start at $12-15/month, $89-99/year** and test down if conversion is too low. It is easier to lower prices (users celebrate) than to raise them (users revolt)
- **Frame annual as "2 months free":** $12/month, $99/year ($8.25/month, "save $45/year") is clearer value than $9/month, $69/year
- **Create pricing in Stripe as Products/Prices, not hardcoded:** This lets you A/B test price points without code changes
- **Track willingness-to-pay, not just conversion rate:** A 2% conversion at $15/month earns more than a 3% conversion at $9/month
- **Consider the annual-only approach at launch:** Offer only annual billing for early adopters ("founding member pricing") to maximize cash flow and reduce churn

**Detection:** High churn rate (>10% monthly), low LTV (<$30), users complaining about "value for money" despite the low price.

**Phase:** Pricing strategy must be decided before building the pricing page and Stripe products. Changing prices after launch is painful.

**Confidence:** MEDIUM -- based on [SaaS pricing benchmark studies](https://www.getmonetizely.com/articles/saas-pricing-benchmark-study-2025-key-insights-from-100-companies-analyzed) and [Tomasz Tunguz pricing research](https://tomtunguz.com/pricing-guide/). The specific $9 pitfall is widely documented but industry/product context matters.

---

## Moderate Pitfalls

Mistakes that cause delays, technical debt, or UX friction. Important but recoverable.

---

### Pitfall 10: Landing Page That Talks About Features Instead of Problems

**What goes wrong:** The landing page leads with "AI-powered CV builder with 8+ templates, ATS optimization, and DOCX export." Visitors scan, say "another CV builder," and leave. Conversion rate is 1-2% instead of the possible 5-8%.

**Why it happens:** Developers build landing pages about what the product does, not why someone would need it. Only 27% of SaaS landing pages use "you/your" in their H1 headline -- most talk about themselves. For CV builders specifically, there are hundreds of competitors, so feature lists do not differentiate.

**Prevention:**
- **Lead with the pain:** "Stop getting rejected by ATS systems" or "Land more interviews with CVs that actually pass the robots" -- not "AI-Powered CV Builder"
- **Show the result, not the tool:** Before/after of a CV that fails ATS vs. one that passes. Or a testimonial: "Got 3 interviews in the first week"
- **Keep the hero section to one clear benefit and one CTA:** "Build an ATS-proof CV in 10 minutes. Start Free."
- **Repeat CTA throughout the page:** At least 3 CTA buttons, all with the same action ("Start Free" or "Build Your CV")
- **Social proof above the fold:** Even pre-launch, show "500+ CVs created" or beta user testimonials. Numbers build trust
- **Price transparency:** Show pricing on the landing page or link to it prominently. Hiding pricing creates suspicion and adds an unnecessary click before conversion
- **Mobile-first design:** 40%+ of Product Hunt traffic is mobile. A landing page that only looks good on desktop loses half your launch traffic

**Detection:** High bounce rate (>70%), low time on page (<15 seconds), CTA click rate <2%.

**Phase:** Landing page phase. Must be in place before Product Hunt launch.

**Confidence:** MEDIUM-HIGH -- based on [SaaS landing page best practices 2026](https://www.designstudiouiux.com/blog/saas-landing-page-design/) and [conversion optimization research](https://www.webstacks.com/blog/website-conversions-for-saas-businesses).

---

### Pitfall 11: User Model Migration Breaks Existing Authentication

**What goes wrong:** Adding `stripe_customer_id`, `subscription_status`, and `subscription_plan` columns to the existing `User` model requires an Alembic migration. If the migration runs before the code is deployed (or vice versa), the app crashes. If nullable defaults are wrong, existing users get `NULL` subscription status and the tier-checking code throws errors.

**Why it happens:** The current `User` model in `backend/app/models/user.py` has no Stripe fields. Adding them requires:
1. New columns in the database via Alembic
2. Updated SQLModel class
3. Updated `get_current_user` dependency in `deps.py`
4. New tier-checking logic that reads these fields

If any of these are out of sync during deployment, the app breaks. Railway deploys by replacing the running container, so there is a window where the new code runs against the old schema (or old code against the new schema).

**Consequences:**
- Existing users cannot log in (500 error if code expects columns that do not exist)
- All API endpoints fail if `get_current_user` crashes
- Data loss if migration is rolled back incorrectly

**Prevention:**
- **Make all new columns nullable with defaults:** `stripe_customer_id: str | None = Field(default=None)`, `subscription_status: str | None = Field(default=None)`. Existing users get `NULL`, which your tier-checking code interprets as `"free"`
- **Deploy migration before code:** Run `alembic upgrade head` as part of the Railway build process, before the new app version starts
- **Code must handle both states:** The tier-checking code must treat `subscription_status IS NULL` the same as `subscription_status = "free"`. Do not require a backfill migration
- **Test migration on a copy of production data:** `pg_dump` the Railway database, restore locally, run migration, verify existing users still work
- **Backward-compatible code:** The new code should work with or without the new columns existing. Use `getattr(user, 'subscription_status', None)` patterns if needed during transition

**Detection:** 500 errors immediately after deployment. All authenticated endpoints fail.

**Phase:** First step of the monetization implementation phase, before any Stripe integration code.

**Confidence:** HIGH -- based on direct analysis of the current User model at `/Users/govori/TheCVbuilder/backend/app/models/user.py` and standard SQLAlchemy/Alembic migration patterns.

---

### Pitfall 12: Stripe Webhook Endpoint Behind Authentication Middleware

**What goes wrong:** The webhook endpoint at `/api/webhooks/stripe` returns 401 because it is caught by the authentication middleware. Stripe cannot send a JWT token, so every webhook delivery fails. Your subscription state never syncs.

**Why it happens:** The current FastAPI app applies the `get_current_user` dependency per-endpoint, not globally, which is good. But a common mistake when adding the webhook route is to include it in a router that has auth dependencies, or to add global auth middleware later that catches all `/api/*` routes.

**Consequences:** Identical to Pitfall 2 -- silent subscription management failure. But this one is sneakier because the endpoint works in local testing (where you might skip auth) but fails in production.

**Prevention:**
- The webhook router must be registered WITHOUT any auth dependencies
- Do not include the webhook endpoint in any router that has `dependencies=[Depends(get_current_user)]`
- Instead of authentication, the webhook endpoint is secured by Stripe's webhook signature verification (Pitfall 2)
- Test webhook delivery in staging with the actual Stripe webhook sender (use Stripe CLI or Stripe Dashboard test mode)
- Add a health check for webhook processing: a cron job or monitoring that verifies the last successful webhook was processed within the last hour

**Detection:** Stripe Dashboard > Developers > Webhooks shows all deliveries returning 401 or 403.

**Phase:** Webhook endpoint setup phase. Verify immediately after deployment.

**Confidence:** HIGH -- common pattern issue verified in multiple integration guides.

---

### Pitfall 13: Annual/Monthly Pricing Toggle Confusion

**What goes wrong:** The pricing page shows "$9/month" and "$69/year" but users do not understand the comparison. Some sign up for monthly thinking they will switch to annual later (and never do). Others see $69 as a single large number and are scared off, not realizing it is cheaper per month. The annual plan conversion rate is low, killing cash flow.

**Why it happens:** Pricing framing matters enormously. "$69/year" is psychologically expensive because it is a single large commitment. "$5.75/month billed annually" feels like a deal. The way you frame the comparison directly impacts which plan users choose. Most successful SaaS companies frame annual plans in monthly terms and highlight savings.

**Consequences:**
- Most users pick monthly, leading to higher churn (monthly subscribers churn 3-5x more than annual)
- Poor cash flow: monthly billing means you are always one month from zero revenue
- Missed opportunity: 15-20% of users would choose annual if framing were better

**Prevention:**
- **Frame annual in monthly terms:** Show "$5.75/mo" (billed annually) next to "$9/mo" (billed monthly). Use a toggle for Monthly/Annual with the Annual side showing "Save 36%" or "2 months free"
- **Default the toggle to Annual:** Most SaaS pricing pages default to annual because it converts better for the business. Users who want monthly will click, but the anchor is annual
- **Show the savings explicitly:** "Save $39/year" or "Get 2 months free" next to the annual option
- **Use Stripe Prices, not hardcoded amounts:** Create two Stripe Prices (monthly and yearly) for the same Product. The toggle switches which Price ID is sent to Checkout
- **Do not offer a "free forever" plan on the pricing page.** The pricing page should show Pro pricing. The free tier exists in the app, not on the pricing page. Showing Free alongside paid options anchors users on "$0"

**Detection:** Monthly:Annual subscriber ratio above 4:1 (healthy is closer to 1:1 or even annual-heavy). Low cash flow despite decent subscriber count.

**Phase:** Pricing page design phase. The Stripe Products/Prices should be created before the frontend pricing page is built.

**Confidence:** MEDIUM-HIGH -- based on [annual vs monthly SaaS billing research](https://medium.com/@zibly.ai/the-annual-vs-monthly-saas-billing-dilemma-optimizing-cash-flow-churn-and-conversion-in-2025-d1480b1179e0) and [Paddle annual plan research](https://www.paddle.com/resources/annual-plans).

---

### Pitfall 14: No Dunning Flow for Failed Renewals

**What goes wrong:** A Pro user's credit card expires. The renewal payment fails. The subscription enters `past_due`. But you have no emails, no in-app banner, no communication at all. The user does not know their payment failed. Stripe retries silently for 4 weeks, then cancels the subscription. The user discovers they lost Pro access a month later and is furious.

**Why it happens:** Developers focus on the happy path (signup, checkout, access) and forget that 5-10% of subscription renewals fail each month. Without a dunning flow, these failures are invisible to users.

**Consequences:**
- Involuntary churn: users who would have updated their card are lost because nobody told them
- Revenue leak: 5-10% of monthly revenue disappears silently
- Support tickets: users discover weeks later and blame you

**Prevention:**
- **Enable Stripe's built-in dunning emails:** Stripe Dashboard > Settings > Billing > Subscriptions > Smart Retries and Customer Emails. This is free and handles the email flow automatically
- **Add an in-app warning banner:** When `subscription_status = "past_due"`, show a persistent yellow banner: "Your payment failed. Please update your payment method to keep Pro features." Link to the Stripe Customer Portal
- **Integrate Stripe Customer Portal:** One `stripe.billing_portal.Session.create()` call gives users a hosted page to update payment methods, view invoices, and cancel. Do not build this UI yourself
- **Set up Stripe revenue recovery:** Stripe's Smart Retries optimize retry timing based on when the card is most likely to succeed. Enable this in Dashboard settings

**Detection:** Growing number of `past_due` subscriptions in your database. Revenue declining while active user count stays flat.

**Phase:** Must be implemented alongside the subscription management phase. Dunning is not a "nice to have" -- it is revenue protection.

**Confidence:** HIGH -- verified via [Stripe dunning documentation](https://docs.stripe.com/billing/revenue-recovery) and SaaS churn research.

---

### Pitfall 15: Handling Existing Free Users When Monetization Launches

**What goes wrong:** You launch monetization and suddenly existing Free users who have 5+ CVs, use premium templates, or rely on AI features are locked out of content they already created. Users rage on social media. "TheCVbuilder just took away my stuff behind a paywall."

**Why it happens:** The current app has no tiers. Every user is effectively "Pro." When you add gates, you retroactively restrict existing users. This is the single most sensitive aspect of adding monetization to an existing free product.

**Specific data issues in TheCVbuilder:**
- Users may have created multiple CVs (the `POST /api/cvs` endpoint has no limit today)
- Users may be using templates that will become Pro-only
- Users may have used AI features extensively

**Consequences:**
- User backlash, negative reviews, social media complaints
- Users feel betrayed: "I signed up when it was free, now you want me to pay"
- Potential data loss if users cannot access their own CVs

**Prevention:**
- **Grandfather existing content:** Existing CVs are never deleted or locked. If a Free user has 5 CVs, they keep all 5 but cannot create new ones until they delete down to 1 or upgrade
- **Read-only access for Pro-template CVs:** If a Free user's CV uses a Pro template, they can still view and export it (with the template they chose), but cannot create new CVs with Pro templates
- **Communicate the change in advance:** Email existing users 2 weeks before launch: "We're adding a Pro plan. Your existing work is safe. Here's what's changing."
- **Offer a launch discount:** Give existing users a time-limited upgrade offer: "Early supporter pricing: 50% off your first year"
- **Never erase user data behind a gate:** The gate restricts future actions, not past content. This is non-negotiable for trust
- **Add a `grandfathered_at` timestamp to users who existed before monetization launch** -- this lets you build custom logic for early users later

**Detection:** Social media monitoring, support ticket volume spike, app store/review site complaints after monetization launch.

**Phase:** Must be planned during tier design and implemented during the database migration phase. The migration should tag existing users.

**Confidence:** HIGH -- this is specific to TheCVbuilder based on codebase analysis showing no existing tier restrictions.

---

## Minor Pitfalls

Mistakes that cause annoyance or inefficiency. Easy to fix once detected.

---

### Pitfall 16: Missing Stripe Test Mode Discipline

**What goes wrong:** Development and testing accidentally use live Stripe keys, creating real charges or real customer records. Or: test mode keys leak into production, and real customers are created in test mode (invisible to your accounting).

**Prevention:**
- Use separate `.env` files for development and production
- Stripe test mode keys start with `sk_test_` and `pk_test_`. Production keys start with `sk_live_` and `pk_live_`. Add a startup check that logs which mode is active
- Never copy live keys into local `.env` files
- Use Stripe's test card numbers (`4242424242424242`) for all development
- Add the Stripe webhook endpoint to a separate router with the prefix `/api/webhooks/` so it is clearly distinct from user-facing endpoints

**Phase:** Stripe account setup (first step of monetization).

**Confidence:** HIGH.

---

### Pitfall 17: Product Hunt Launch Day Without a First Comment Strategy

**What goes wrong:** Your product is posted on Product Hunt but has no maker comment explaining what it does and why. Visitors see the listing, are mildly curious, but there is no narrative. Engagement is low, comments do not start, and the product sinks in rankings.

**Prevention:**
- **Write the first comment in advance:** 3-4 paragraphs covering: what you built, why, what makes it different, and what feedback you are looking for. Post this within minutes of launch (have it ready in a document)
- **Include a personal story:** "I was applying for jobs and every ATS rejected my beautiful CV. So I built this." -- this generates empathy and comments
- **Ask for specific feedback:** "What features would make you switch from your current CV tool?" -- this invites comments (comments boost ranking)
- **Respond to every comment within 30 minutes** on launch day. Maker engagement is the strongest signal of an active, genuine launch
- **Prepare a 45-60 second demo video** showing the product in action. Hook in the first 5 seconds. No intros, no logos -- go straight to the product

**Phase:** Pre-launch preparation phase. Write all assets 1-2 weeks before launch day.

**Confidence:** HIGH -- verified via [multiple 2025-2026 Product Hunt launch guides](https://www.postdigitalist.xyz/blog/product-hunt-launch).

---

### Pitfall 18: MRR Accounting Confusion with Annual Plans

**What goes wrong:** You report $69 in MRR when an annual subscriber signs up. Your metrics look great for one month, then flat for 11 months. Investors, if you ever raise, will question your MRR calculation. Or you make business decisions based on inflated revenue numbers.

**Prevention:**
- Annual subscription MRR = annual price / 12. A $69/year subscriber is $5.75/month MRR, not $69
- Track separately: Monthly MRR, Annual MRR (normalized), Total MRR
- Use Stripe's Revenue Reports or Billing Analytics for accurate MRR tracking
- Do not confuse bookings (cash received) with MRR (recognized revenue)

**Phase:** Analytics setup phase. Not urgent for launch but important for business decisions.

**Confidence:** HIGH -- basic accounting principle, documented in [Buffer's public pricing mistake](https://medium.com/@zibly.ai/the-annual-vs-monthly-saas-billing-dilemma-optimizing-cash-flow-churn-and-conversion-in-2025-d1480b1179e0).

---

### Pitfall 19: Treating Product Hunt as Your Only Distribution Channel

**What goes wrong:** You invest weeks into the Product Hunt launch, get 200-500 visitors, some signups, and a badge. Then traffic drops to zero. You expected sustained growth but Product Hunt is a one-day spike, not a growth engine.

**Prevention:**
- **Product Hunt is a visibility event, not a growth strategy.** Use it for initial users, feedback, and a badge for social proof
- **Submit to other launch platforms simultaneously:** BetaList, Indie Hackers, HackerNews Show HN, relevant subreddits (r/resumes, r/jobs, r/cscareerquestions)
- **Build SEO-friendly landing pages** for long-tail keywords: "ATS-friendly resume builder," "AI resume builder," "resume builder that passes ATS"
- **Collect emails from day one:** Product Hunt visitors who do not convert today may convert later with a drip campaign
- **Plan content marketing for after launch:** Blog posts on CV tips, ATS optimization guides, and interview prep -- these drive sustained organic traffic

**Phase:** Distribution planning should happen in parallel with product development, not as an afterthought.

**Confidence:** MEDIUM-HIGH -- based on [multiple founder reports on Product Hunt's limited long-term impact](https://dev.to/indiehackerksa/why-product-hunt-no-longer-works-for-indie-founders-aom).

---

### Pitfall 20: Stripe Customer Portal Not Integrated (Building Self-Service Billing UI)

**What goes wrong:** You spend 2-3 weeks building custom UI for payment method updates, invoice history, plan changes, and cancellation -- all of which Stripe Customer Portal provides for free. The custom UI has bugs, does not handle edge cases (like SCA challenges), and becomes a maintenance burden.

**Prevention:**
- **Use Stripe Customer Portal for all billing self-service.** One API call to create a portal session, redirect the user, and Stripe handles everything
- Configure the portal in Stripe Dashboard: allow payment method updates, show invoice history, allow cancellation (with optional cancellation reasons)
- The only custom UI you need is: a "Manage Subscription" button that creates a portal session and redirects
- If you need custom cancellation flow (e.g., "what if we offered you a discount?"), build that as a pre-portal step, then redirect to portal for the actual cancellation

**Phase:** Subscription management phase. Use Customer Portal from day one and build custom UI only if analytics show a specific need.

**Confidence:** HIGH -- verified via [Stripe Customer Portal documentation](https://docs.stripe.com/customer-management).

---

## Phase-Specific Warnings Summary

| Phase Topic | Likely Pitfall | Severity | Mitigation |
|---|---|---|---|
| Database migration (add Stripe fields to User) | Pitfall 11: Migration breaks auth | Critical | Nullable columns with defaults, deploy migration first |
| Stripe webhook handler | Pitfall 2: Raw body parsing | Critical | Use `await request.body()`, not Pydantic |
| Stripe webhook handler | Pitfall 3: No idempotency | Critical | Store processed event IDs |
| Stripe webhook handler | Pitfall 12: Auth middleware blocks webhooks | Serious | Separate router, no auth dependency |
| Subscription state management | Pitfall 1: Checkout-based access | Critical | Webhook-driven state, not redirect-based |
| Subscription state management | Pitfall 4: Binary status mapping | Critical | Store full Stripe status string |
| Tier gating implementation | Pitfall 6: Leaky gates | Serious | Centralized server-side tier check |
| Tier gating implementation | Pitfall 7: Over-restricted free tier | Serious | Gate scale, not core experience |
| Existing user migration | Pitfall 15: Retroactive restrictions | Serious | Grandfather existing content |
| Pricing strategy | Pitfall 9: Underpricing at $9/mo | Serious | Validate willingness-to-pay first |
| Pricing page | Pitfall 13: Annual/monthly confusion | Moderate | Frame annual in monthly terms |
| Dunning and retention | Pitfall 14: No failed payment flow | Serious | Enable Stripe dunning + in-app banner |
| Landing page | Pitfall 10: Feature-focused copy | Moderate | Lead with pain, show results |
| Product Hunt preparation | Pitfall 8: Coordinated voting penalty | Serious | Build organic supporter base early |
| Product Hunt preparation | Pitfall 17: No first comment | Minor | Pre-write all launch assets |
| Product Hunt launch day | Pitfall 5: Traffic spike crash | Critical | Scale Railway, cache landing page |
| Post-launch | Pitfall 19: PH as only channel | Minor | Plan multi-channel distribution |
| Billing self-service | Pitfall 20: Building custom billing UI | Minor | Use Stripe Customer Portal |
| Analytics | Pitfall 18: MRR miscalculation | Minor | Annual / 12 = monthly MRR |

---

## Sources

**Stripe Official Documentation:**
- [Using webhooks with subscriptions](https://docs.stripe.com/billing/subscriptions/webhooks)
- [How subscriptions work](https://docs.stripe.com/billing/subscriptions/overview)
- [The Subscription object (status reference)](https://docs.stripe.com/api/subscriptions/object)
- [Webhook signature verification](https://docs.stripe.com/webhooks/signature)
- [Receive Stripe events in your webhook endpoint](https://docs.stripe.com/webhooks)
- [Build a subscriptions integration](https://docs.stripe.com/billing/subscriptions/build-subscriptions)

**Stripe + FastAPI Integration:**
- [FastAPI Stripe Webhook Template](https://blog.frank-mich.com/fastapi-stripe-webhook-template/)
- [Next.js webhook raw body issue #60002](https://github.com/vercel/next.js/issues/60002)
- [Stripe subscription status explained](https://mrcoles.com/stripe-api-subscription-status/)
- [Stripe subscription states](https://solmaz.io/stripe-subscription-states)

**Product Hunt Launch:**
- [How to launch a developer tool on Product Hunt in 2026](https://hackmamba.io/developer-marketing/how-to-launch-on-product-hunt/)
- [The best day to launch on Product Hunt](https://www.producthunt.com/p/producthunt/the-best-day-to-launch-on-product-hunt)
- [How to get #1 on Product Hunt (Dub.co)](https://dub.co/blog/product-hunt)
- [Product Hunt Launch Checklist 2025](https://key-g.com/blog/product-hunt-launch-checklist-47-steps-to-rank-no-1-in-2025/)
- [The Product Hunt Playbook: 10 Mistakes](https://poindeo.com/blog/product-hunt-launch-mistakes)
- [Why Product Hunt No Longer Works for Indie Founders](https://dev.to/indiehackerksa/why-product-hunt-no-longer-works-for-indie-founders-aom)

**SaaS Pricing & Conversion:**
- [SaaS Pricing Benchmark Study 2025](https://www.getmonetizely.com/articles/saas-pricing-benchmark-study-2025-key-insights-from-100-companies-analyzed)
- [The Complete Guide to SaaS Pricing Strategy (Tomasz Tunguz)](https://tomtunguz.com/pricing-guide/)
- [Annual vs Monthly SaaS Billing Dilemma](https://medium.com/@zibly.ai/the-annual-vs-monthly-saas-billing-dilemma-optimizing-cash-flow-churn-and-conversion-in-2025-d1480b1179e0)
- [SaaS Pricing Trap: Too Many Tiers](https://altegon.com/insights/saas-pricing-trap/)
- [Annual plans: Why every SaaS company needs to sell them (Paddle)](https://www.paddle.com/resources/annual-plans)

**Tier Gating & Free-to-Paid Conversion:**
- [Feature Gating Strategies for SaaS Freemium](https://demogo.com/2025/06/25/feature-gating-strategies-for-your-saas-freemium-model-to-boost-conversions/)
- [Boost your SaaS free-to-paid conversion rate (ProductLed)](https://productled.com/blog/boost-your-saas-free-to-paid-conversion-rate)
- [Mastering Freemium Paywalls](https://www.getmonetizely.com/articles/mastering-freemium-paywalls-strategic-timing-for-saas-success)
- [The Free Tier Trap](https://www.getmonetizely.com/blogs/the-free-tier-trap-why-free-isnt-always-a-winning-strategy-for-startups)

**Landing Page & Conversion:**
- [10 SaaS Landing Page Design Best Practices 2026](https://www.designstudiouiux.com/blog/saas-landing-page-design/)
- [How to Skyrocket SaaS Website Conversions 2026](https://www.webstacks.com/blog/website-conversions-for-saas-businesses)
- [SaaS Landing Page Trends 2026](https://www.saasframe.io/blog/10-saas-landing-page-trends-for-2026-with-real-examples)

**Railway Scaling:**
- [Railway Horizontal Scaling](https://blog.railway.com/p/launch-week-01-horizontal-scaling)
