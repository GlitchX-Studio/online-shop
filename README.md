# glitchx-studio marketplace

Section one is the public storefront. Run `npm install` and `npm run dev` with Node.js 22 or newer, then open the local URL printed by Vite. Use `npm test` for the cart checks and `npm run build` for a production build.

| Screen | Route |
| --- | --- |
| Home | `/` |
| Catalog | `/catalog` |
| Product | `/products/glitchx-headphones` |
| Shop | `/shops/peak-audio-pk` or `/shops/homecrafts` |
| Guest cart | `/cart` |

The catalog and shop filters use URL parameters. Product and shop records live in `src/catalog.js`. The guest cart uses browser storage. Product photography loads from Unsplash. This section runs entirely in the browser.

For the two-shop demo, add one GlitchX Wireless Headphones and one Luma Desk Lamp. The cart shows PKR 18,249 in goods, PKR 400 delivery and PKR 18,649 total. Use **Continue to checkout** to start section two.

## Section two · buyer demo

Create an account with fictional details and open the on-screen demo inbox to verify your email. Sign in, enter the new-device code, save an address, and continue to demo payment. A decline keeps the order available for retry. Success clears the purchased cart and shows a shipment per shop. Under Account → Reviews, add the optional delivered sample to try writing, editing and deleting a review.

Buyer profiles, remembered browser state, carts, addresses, payment attempts, orders and reviews are stored locally in this browser. This frontend preview simulates authentication, email delivery, sessions and payment. It cannot synchronize between devices or enforce server permissions. Use a separate demo password. Backend delivery, inventory reservations and seller fulfilment come in later phases.

| Buyer screen | Route |
| --- | --- |
| Sign-in and login code | `/login` |
| Registration | `/register` |
| Email verification | `/verify-email` |
| Password recovery | `/forgot-password` and `/reset-password` |
| Settings | `/account` |
| Saved addresses | `/account/addresses` |
| Checkout | `/checkout` |
| Payment | `/payment/:id` |
| Confirmation | `/orders/:id/confirmation` |
| History and tracking | `/account/orders` and `/account/orders/:id` |
| Reviews | `/account/reviews` |
