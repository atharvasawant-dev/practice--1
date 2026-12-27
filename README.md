# DropQuest (Standalone Preview Prototype)

DropQuest brings people to real places through free quests and one-time partner coupons. This prototype runs entirely in the browser with clearly labeled preview data and local state (`localStorage`).

No database, API keys, external services, or backend credentials are required.

## Run locally

```bash
npm install
npm run dev
```

To create a production build:

```bash
npm run build
```

## What works in this prototype

- **Player Map Flow**: Interactive retro harbor town map with pan/zoom, place & quest search suggestions, simulated locate button, clearly labeled preview data, and Pip the fox guide giving short tips.
- **Quest Details & Play**: Shop name, task, start/end times, `Winner gets: [coupon]`, optional check-in coupon, prototype sign-in modal, idempotent joining (already joined treated as success), simulated `I'm here` check-in, treasure secret code submission (rule: `First player with the correct code wins.`), local photo/creative image uploads, inline preview host winner selection with reason, and local quest reporting.
- **My Coupons**: Sample one-time coupon codes with `Available`, `Pending save` (with Retry), `Redeemed`, and `Expired` statuses, plus code copy.
- **Partner Flow**:
  - Non-partners see **For businesses** with a partner request form that writes into Scout HQ.
  - Approved sample partner accounts (switch to **Samira Patel** in Sign in) see **My Shop** with exactly three tabs: **New quest** (no reward type selector; defaults ready for backend: `minPlayers: 2`, `maxPlayers: 500`, `rewardKind: "none"`), **Redeem**, and **Results**.
  - Includes a toggle to simulate coupon save failures so you can verify the pending/retry recovery flow.
- **Scout HQ (Prototype only)**: Simulated-permission admin screen covering partner requests, shops and staff, quest approvals, reports, partner plan billing activity, and overdue photo/creative winner decisions.
- **Reset Data**: Open the Info (`i`) button in the header to view notes and reset preview data back to its initial state.

## What needs a real backend later

- Real user authentication and server-enforced roles/permissions
- Server-side GPS geofence verification for check-ins
- Hidden/hashed treasure secret codes and atomic first-correct-code winner locking
- Cloud image upload storage and moderation for photo/creative entries
- Transactional one-time coupon issuance, expiration, and redemption
- Partner subscription billing integration and report notifications
