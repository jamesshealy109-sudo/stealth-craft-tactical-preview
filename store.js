// The catalog uses Fourthwall variant IDs (not listing IDs) and whole US dollars.
const shop = (() => {
  const origin = 'https://stealth-craft-tactical-shop.fourthwall.com';
  const products = [
    {
      id: 'standard', category: 'standard', price: 50,
      variant: '802a50d4-7cd3-4cf9-8a92-a93f77ba882e',
      name: 'Standard Kydex Holster', photos: ['standard', 'coyote'],
      description: 'For a firearm without attachments. Choose inside or outside the waistband.',
      colors: 'Black, coyote brown, or both', slug: 'new-product',
    },
    {
      id: 'standard-color', category: 'standard', price: 60,
      variant: '518c6dcf-8948-4b65-bbfb-3c7b2b4f4ada',
      name: 'Custom Color Holster', photos: ['purple', 'clip'],
      description: 'Choose your own colors for a Kydex holster shaped for a firearm without attachments.',
      colors: 'Up to two custom colors', slug: 'kydex-holster-no-furniture-various-color',
    },
    {
      id: 'equipped', category: 'equipped', price: 60,
      variant: '5202f153-c580-4d56-92b3-6ffb1256909c',
      name: 'Holster With Attachments', photos: ['black-light', 'tan-light'],
      description: 'For a firearm with a light, optic, or other accessories. Include the make and model of each attachment.',
      colors: 'Black, coyote brown, or both', slug: 'kydex-holster-with-furniture',
    },
    {
      id: 'equipped-color', category: 'equipped', price: 70,
      variant: '33e53cbf-7932-45f7-b8b7-3cf085817dc9',
      name: 'Custom Color Holster With Attachments', photos: ['tan-light'],
      description: 'A Kydex holster in your choice of colors, shaped for your firearm and its accessories. Include every attachment in your order details.',
      colors: 'Up to two custom colors', slug: 'kydex-holster-with-furniture-various-color',
    },
    {
      id: 'combo', category: 'holders', price: 100,
      variant: '091cb320-dc4a-4941-bd84-5ef85e31c907',
      name: 'Holster + Mag Holder', photos: ['combo', 'reverse'],
      description: 'A custom Kydex holster with a connected magazine holder. Include your firearm and magazine details.',
      colors: 'Up to two custom colors', slug: 'kydex-holster-with-mag-hold-various-color',
    },
    {
      id: 'holder', category: 'holders', price: 40,
      variant: '74276b5c-2875-4c55-8b90-fe03ada13696',
      name: 'Mag Holder', photos: ['holder'],
      description: 'One magazine holder attachment in your choice of colors. Holster sold separately.',
      colors: 'Up to two custom colors', slug: 'mag-holder-various-color',
    },
  ];

  function lines(cart) {
    return products.filter(({ id }) => Number.isInteger(cart?.[id]) && cart[id] >= 1 && cart[id] <= 99);
  }

  function parseCart(raw) {
    try {
      const cart = JSON.parse(raw);
      return Object.fromEntries(lines(cart).map(({ id }) => [id, cart[id]]));
    } catch {
      return {};
    }
  }

  function subtotal(cart) {
    return lines(cart).reduce((total, product) => total + product.price * cart[product.id], 0);
  }

  function checkoutURL(cart) {
    const items = lines(cart).map(({ id, variant }) => variant + ':' + cart[id]);
    if (!items.length) return null;
    const query = new URLSearchParams({ products: items.join(','), currency: 'USD' });
    return origin + '/cart/checkout?' + query;
  }

  return { origin, products, lines, parseCart, subtotal, checkoutURL };
})();

if (typeof module !== 'undefined') module.exports = shop;
