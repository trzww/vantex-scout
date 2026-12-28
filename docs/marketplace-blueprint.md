# VANTEX — Marketplace Blueprint

## Product direction

VANTEX is a two-sided brand and creator marketplace. Brands use it to find promoters; promoters use it to find paid brand campaigns. VANTEX records and oversees every introduction, agreement, campaign milestone, and payment status so the platform can account for its commission and resolve disputes.

The first market is Qatar. The first release should be a small, manually assisted marketplace—not a costly, fully automated platform.

## Two sides of the marketplace

### Brand accounts
- Create a business profile and verified contact details.
- Publish a campaign with product/service, target audience, location, deliverables, deadline, and total budget.
- Browse creator profiles and request a collaboration.
- Compare offers and accept a documented proposal.
- Track campaign milestones and confirm delivery.

### Promoter / creator accounts
- Create a profile with platforms, public profile links, content categories, audience location, follower ranges, engagement evidence, and rates.
- Browse open campaigns and submit proposals.
- Receive and accept documented offers.
- Upload links or evidence when deliverables are published.
- Track campaign status and payment status.

## VANTEX control and transparency

Every campaign must have a VANTEX campaign record containing:
- Brand and creator account IDs.
- Campaign brief and agreed deliverables.
- Agreed total price, platform fee/commission, and creator payout.
- Proposal and acceptance timestamps.
- Milestones, deadlines, proof of delivery, and approval/dispute status.
- Payment-provider references and payment/payout status.

No campaign is marked complete until the required deliverables are submitted and reviewed. Both parties can see the agreed commercial terms. VANTEX admin can see the full transaction ledger and status history.

The platform should encourage and contractually require deals initiated through VANTEX to be completed through the recorded VANTEX workflow. It cannot technically guarantee that users will never arrange off-platform deals, so use clear terms, value-added campaign management, and audit records to reduce leakage.

## Money flow

- Display the brand's total price, VANTEX fee, and creator's net payout before either party accepts.
- Calculate the fee from a configurable platform setting, not a hard-coded percentage.
- Use a suitable payment provider and payout arrangement that is legally available for the operating entity and market.
- Do not hold customer funds or promise escrow until the payment provider and required legal/regulatory permissions support that flow.
- Record gross amount, fee, refunds, disputes, provider fees, and net payout in an immutable transaction ledger.
- Never treat a campaign as paid merely because a user clicks a button; payment status must come from the provider or verified admin reconciliation.

## MVP release order

1. Brand and promoter registration / profile forms.
2. Campaign creation and campaign discovery.
3. Creator applications and brand invitations.
4. Offer acceptance with a clear price and fee breakdown.
5. Admin dashboard and transaction ledger.
6. Payment-provider integration only after provider eligibility, fees, and compliance are confirmed.
7. Reviews, dispute handling, notifications, and automation.

## Initial operating model

Start in Qatar with a narrow pilot and manually verify the first brands and creators. VANTEX can help match and manage the first campaigns while the marketplace records each step. Automate only after real usage shows which workflow is repeated.

## Data and security principles

- Separate brand, creator, and admin permissions.
- Never expose private contact details or transaction records to unrelated users.
- Store consent, terms acceptance, and timestamped campaign changes.
- Validate creator claims and require public profile links; label unverified metrics clearly.
- Keep a reliable export/backup of campaign and finance records.
