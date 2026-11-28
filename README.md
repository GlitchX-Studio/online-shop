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

For the two-shop demo, add one GlitchX Wireless Headphones and one Luma Desk Lamp. The cart shows PKR 18,249 in goods, PKR 400 delivery and PKR 18,649 total. Buyer checkout belongs to section two.

