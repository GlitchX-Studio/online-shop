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

## Section three · seller workspace

Use **Seller center** in the footer or open `/seller/login`. Choose **Peak Audio PK** or **HomeCrafts** under **Try a demo shop**. The page fills in the seller email and shows the local demo password. The same sign-in and new-browser code flow serves buyers and sellers. Use **Switch seller** to inspect the other shop.

| Screen | Route |
| --- | --- |
| Application and status | `/seller/apply`, `/seller/status` |
| Seller sign-in | `/seller/login` |
| Dashboard | `/seller/dashboard` |
| Storefront editor | `/seller/storefront` |
| Products and editor | `/seller/products`, `/seller/products/new`, `/seller/products/:id` |
| Shop orders and fulfilment | `/seller/orders`, `/seller/orders/:id` |

A verified buyer can submit a shop application. Applications wait for staff review in section four. The two demo sellers already have approved shops. Storefront and listing edits use HTTPS image URLs. Published listings, variants and prices appear in the public shop in the same browser. A draft can be deleted until it has been published.

To test fulfilment, place a paid order as a buyer with one item from each shop. Sign in as Peak Audio PK, open **Orders**, enter a tracking reference and mark its shipment as shipped. Return to the buyer account to see the updated tracking beside HomeCrafts’ independent shipment. Mark a shipment delivered to unlock the buyer’s review. Dashboard sales and refunds exclude delivery charges.
