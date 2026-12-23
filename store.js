// Preview prices are in whole US dollars. Pattern requests use the custom color
// price as a starting estimate until the shop confirms the design.
const shop = (() => {
  const products = [
    {
      id: 'standard', category: 'standard', price: 50,
      name: 'Standard Kydex Holster', photos: ['standard', 'coyote'],
      description: 'For a firearm without attachments. Choose inside or outside the waistband.',
      colors: 'Black, coyote brown, or both',
    },
    {
      id: 'standard-color', category: 'standard', price: 60,
      name: 'Custom Color Holster', photos: ['purple', 'clip'],
      description: 'Choose your own colors for a Kydex holster shaped for a firearm without attachments.',
      colors: 'Up to two custom colors',
    },
    {
      id: 'equipped', category: 'equipped', price: 60,
      name: 'Holster With Attachments', photos: ['black-light', 'tan-light'],
      description: 'For a firearm with a light, optic, or other accessories. Include the make and model of each attachment.',
      colors: 'Black, coyote brown, or both',
    },
    {
      id: 'equipped-color', category: 'equipped', price: 70,
      name: 'Custom Color Holster With Attachments', photos: ['tan-light'],
      description: 'A Kydex holster in your choice of colors, shaped for your firearm and its accessories. Include every attachment in your order details.',
      colors: 'Up to two custom colors',
    },
    {
      id: 'combo', category: 'holders', price: 100,
      name: 'Holster + Mag Holder', photos: ['combo', 'reverse'],
      description: 'A custom Kydex holster with a connected magazine holder. Include your firearm and magazine details.',
      colors: 'Up to two custom colors',
    },
    {
      id: 'holder', category: 'holders', price: 40,
      name: 'Mag Holder', photos: ['holder'],
      description: 'One magazine holder attachment in your choice of colors. Holster sold separately.',
      colors: 'Up to two custom colors',
    },
  ];

  // Designs are shown in the shop but kept out of the priced catalog.
  const shirts = [
    {
      id: 'night-ops', category: 'shirts', name: 'Night Ops T-Shirt', photos: ['night-ops'], price: null,
      description: 'A small logo on the chest and a skull-masked operator on the back.',
      alt: 'Black T-shirt, front and back, with a white, lime and purple chest logo and a skull-masked operator with a red laser.',
    },
    {
      id: 'mors-vitam', category: 'shirts', name: 'Mors Vitam Spirat T-Shirt', photos: ['mors-vitam'], price: null,
      description: 'Moonlight, flowers and a helmeted skeleton in olive, gold and tan.',
      alt: 'A helmeted skeleton among flowers beneath a moonlit stone arch inscribed MORS VITAM SPIRAT on black.',
    },
    {
      id: 'rifle-crest', category: 'shirts', name: 'Rifle Crest T-Shirt', photos: ['rifle-crest'], price: null,
      description: 'Distressed cream lettering frames an upright rifle on black.',
      alt: 'STEALTH CRAFT TACTICAL in a cream arch above a vertical rifle on a black background.',
    },
  ];

  const finishes = {
    black: 'Black', coyote: 'Coyote brown', 'two-tone': 'Black + coyote brown',
    custom: 'Custom', pattern: 'Pattern request',
  };
  const customFinish = finish => finish === 'custom' || finish === 'pattern';

  function productFor(kind, finish) {
    if (!['standard', 'equipped', 'combo', 'holder'].includes(kind)) return null;
    if (typeof finish !== 'string' || !Object.hasOwn(finishes, finish)) return null;
    const hasColorTier = kind === 'standard' || kind === 'equipped';
    const id = hasColorTier && customFinish(finish) ? kind + '-color' : kind;
    return products.find(p => p.id === id) || null;
  }

  function normalize(draft) {
    if (!draft || typeof draft !== 'object' || Array.isArray(draft)) return null;
    const {quantity} = draft;
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) return null;
    const line = {quantity};
    for (const key of ['kind','model','carry','draw','attachments','magazine','finish','primary','secondary','notes']) {
      const value = draft[key] === undefined ? '' : draft[key];
      if (typeof value !== 'string') return null;
      line[key] = value.trim();
      if (line[key].length > (key === 'notes' ? 360 : 120)) return null;
    }
    const {kind, finish} = line;
    if (!productFor(kind, finish)) return null;
    // A change of selection must not carry stale, hidden fields into the order.
    if (kind === 'holder') {
      line.model = line.carry = line.draw = '';
    } else if (!line.model || !['IWB','OWB'].includes(line.carry) || !['Left','Right'].includes(line.draw)) return null;
    if (kind === 'standard' || kind === 'holder') line.attachments = '';
    if (kind === 'equipped' && (!line.attachments || /^(?:none|no|n\/a|[-–—])$/i.test(line.attachments))) return null;
    if (kind === 'holder' || kind === 'combo') {
      if (!line.magazine) return null;
    } else line.magazine = '';
    if (customFinish(finish)) {
      if (!line.primary) return null;
    } else line.primary = line.secondary = '';
    return line;
  }

  function finishLabel({finish, primary, secondary}) {
    if (!Object.hasOwn(finishes, finish)) return '';
    const label = finishes[finish];
    if (!customFinish(finish) || !primary) return label;
    return label + ' · ' + [primary, secondary].filter(Boolean).join(' + ');
  }

  function subtotal(lines) {
    if (!Array.isArray(lines)) return null;
    let dollars = 0;
    for (const draft of lines) {
      const line = normalize(draft);
      if (!line) return null;
      dollars += productFor(line.kind, line.finish).price * line.quantity;
    }
    return dollars;
  }

  return { products, shirts, productFor, normalize, finishLabel, subtotal };
})();

if (typeof module !== 'undefined') module.exports = shop;
