export const shops = {
  'peak-audio-pk': { name: 'Peak Audio PK', city: 'Lahore', description: 'Headphones, speakers and accessories for everyday listening.', initials: 'PA' },
  homecrafts: { name: 'HomeCrafts', city: 'Karachi', description: 'Lighting and considered objects for your desk and home.', initials: 'HC' },
};

const photo = (id) => 'https://images.unsplash.com/' + id + '?auto=format&fit=crop&w=1000&q=85';

// Prices and delivery charges are stored in paisa.
export const products = [
  { id: 'glitchx-headphones', name: 'GlitchX Wireless Headphones', shop: 'peak-audio-pk', category: 'Headphones', price: 1249900, stock: 12, photo: photo('photo-1546435770-a3e426bf472b'), description: 'Over-ear wireless headphones with cushioned ear cups and an adjustable headband.' },
  { id: 'luma-desk-lamp', name: 'Luma Desk Lamp', shop: 'homecrafts', category: 'Lighting', price: 575000, stock: 8, photo: photo('photo-1507473885765-e6ed057f782c'), description: 'A compact task lamp with a warm glow for a reading corner or desk.' },
  { id: 'pulse-speaker', name: 'Pulse Portable Speaker', shop: 'peak-audio-pk', category: 'Speakers', price: 690000, stock: 6, photo: photo('photo-1608043152269-423dbba4e7e1'), description: 'A portable wireless speaker for music at home or on the move.' },
  { id: 'studio-chair', name: 'Studio Accent Chair', shop: 'homecrafts', category: 'Furniture', price: 1890000, stock: 3, photo: photo('photo-1598300042247-d088f8ab3a91'), description: 'An upholstered accent chair for a quiet corner.' },
  { id: 'monitor-headphones', name: 'Studio Monitor Headphones', shop: 'peak-audio-pk', category: 'Headphones', price: 890000, stock: 5, photo: photo('photo-1583394838336-acd977736f90'), description: 'Wired over-ear headphones for your desktop listening setup.' },
  { id: 'reading-light', name: 'Arc Reading Light', shop: 'homecrafts', category: 'Lighting', price: 740000, stock: 4, photo: photo('photo-1507473885765-e6ed057f782c'), description: 'A soft accent light for relaxed evenings in the living room.' },
];

export const formatPrice = (paisa) => 'PKR ' + (paisa / 100).toLocaleString('en-PK');
export const shippingPerShop = 20000;
export const cartKey = 'glitchx.guest-cart.v1';

export function cleanCart(input, inventory = products) {
  const cart = {};
  for (const item of inventory) {
    const quantity = input?.[item.id];
    if (Number.isInteger(quantity) && quantity > 0) cart[item.id] = Math.min(quantity, item.stock);
  }
  return cart;
}

export function summarizeCart(cart, inventory = products) {
  const groups = {};
  let subtotal = 0;
  for (const item of inventory) {
    const quantity = cart[item.id];
    if (!quantity) continue;
    (groups[item.shop] ??= []).push({ item, quantity });
    subtotal += item.price * quantity;
  }
  const shipping = Object.keys(groups).length * shippingPerShop;
  return { groups, subtotal, shipping, total: subtotal + shipping };
}
