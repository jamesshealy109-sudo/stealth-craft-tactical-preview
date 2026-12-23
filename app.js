'use strict';

(() => {
  const $ = (s, root = document) => root.querySelector(s);
  const icon = name => `<svg class="icon" aria-hidden="true"><use href="#${name}"/></svg>`;
  const asset = name => window.previewImages?.[name] || `assets/products/${name}.webp`;
  const item = id => shop.products.find(p => p.id === id);
  const contact = shop.origin + '/contact';
  const storageKey = 'sct-cart-v1';
  const dialog = $('#panel');
  const content = $('#panel-body');
  const title = $('#panel-title');
  const stack = [];
  const nav = $('#navigation');
  const menu = $('.hamburger');
  const drop = $('.shop-toggle');
  const shopLinks = $('#shop-links');
  let returnFocus;
  let cart = {};
  try { cart = shop.parseCart(localStorage.getItem(storageKey)); } catch { /* Session-only cart. */ }

  const photos = {
    'black-light': 'Black Kydex shell with brass eyelets and twin belt clips',
    coyote: 'Coyote brown standard holster with black clips',
    purple: 'Purple custom color shell',
    combo: 'Holster and mag holder joined with green cord',
    standard: 'Black standard Kydex holster with brass hardware',
    'tan-light': 'Coyote brown shell molded around attachments',
    reverse: 'Reverse side of the holster and mag holder combo',
    clip: 'Black Kydex shell with two belt clips',
    holder: 'Magazine holder attachment with green lacing',
  };
  const gallery = Object.keys(photos);
  $('#shots').innerHTML = gallery.slice(0,5).map((name, i) => `
    <button data-slide="${i}" aria-label="Enlarge photo of ${photos[name]}">
      <img loading="lazy" src="${asset(name)}" alt="${photos[name]}">${icon('plus')}
    </button>`).join('');
  $('#year').textContent = new Date().getFullYear();

  function showDropdown(open) {
    drop.setAttribute('aria-expanded', open);
    shopLinks.hidden = !open;
  }
  function showMenu(open) {
    menu.setAttribute('aria-expanded', open);
    menu.innerHTML = icon(open ? 'close' : 'menu');
    nav.classList.toggle('expanded', open);
    showDropdown(false);
  }
  menu.addEventListener('click', e => {
    showMenu(!nav.classList.contains('expanded'));
    if (e.detail === 0 && nav.classList.contains('expanded')) drop.focus();
  });
  drop.addEventListener('click', () => showDropdown(shopLinks.hidden));
  nav.addEventListener('click', e => { if (e.target.closest('a')) showMenu(false); });
  function handleOutside(e) {
    // On mobile, collapsing the submenu before a tap finishes would move its target.
    if (!e.target.closest('.shop-menu') && !nav.classList.contains('expanded')) showDropdown(false);
    if (!e.target.closest('.mast') || e.target.closest('.identity')) showMenu(false);
  }
  document.addEventListener('pointerdown', handleOutside);
  document.addEventListener('focusin', handleOutside);
  window.matchMedia('(max-width:950px)').addEventListener('change', () => showMenu(false));

  // Each dialog view has its own state so returning to results keeps the filter and search.
  function render(view, {keepFocus = false} = {}) {
    const {type, data} = view;
    const renderer = views[type];
    const screen = renderer(data);
    dialog.className = screen.size || '';
    title.textContent = screen.title;
    $('#back').hidden = stack.length < 2;
    content.innerHTML = screen.html;
    screen.mount?.();
    if (!dialog.open) dialog.showModal();
    if (!keepFocus) {
      dialog.scrollTop = view.scroll || 0;
      const target = view.previousButton && $(view.previousButton, content);
      (target || $(screen.focus || '#panel-title')).focus({ preventScroll: true });
    }
  }

  function openView(type, data = {}, replace = false) {
    if (!dialog.open) {
      returnFocus = nav.classList.contains('expanded') ? menu :
        (!shopLinks.hidden ? drop : document.activeElement);
      showMenu(false);
    } else if (replace) {
      stack.pop();
    } else {
      const prev = stack.at(-1);
      prev.scroll = dialog.scrollTop;
      const active = document.activeElement;
      prev.previousButton = active.dataset.product ? `[data-product="${active.dataset.product}"]` : '';
    }
    if (type === 'cart' && stack.at(-1)?.type === 'cart') stack.pop();
    const view = {type, data};
    stack.push(view);
    render(view);
  }

  $('#close-panel').onclick = () => dialog.close();
  $('#back').onclick = () => {
    stack.pop();
    render(stack.at(-1));
  };
  dialog.addEventListener('close', () => {
    stack.length = 0;
    content.replaceChildren();
    returnFocus?.focus({preventScroll:true});
  });
  dialog.addEventListener('click', e => {
    if (e.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) dialog.close();
  });

  const filters = {all:'All gear',standard:'Standard',equipped:'With attachments',holders:'Mag holders & combos'};
  function catalog(data) {
    return {
      title: data.search ? 'Search gear' : 'Shop all gear',
      size: 'wide',
      focus: data.search ? '#query' : undefined,
      html: (data.search ? `<label class="search-input">${icon('search')}<input id="query" type="search" autocomplete="off" aria-label="Search gear" placeholder="Try holster, optic, mag, or color"></label>` :
        `<div class="filters" role="group" aria-label="Filter products">${Object.entries(filters).map(([id,label]) =>
          `<button data-filter="${id}" aria-pressed="${data.filter === id}">${label}</button>`).join('')}</div>`) +
        '<div class="list" id="results" aria-live="polite"></div><button class="secondary" data-view="finder">Need help choosing? Find your fit</button>',
      mount() {
        function updateResults() {
          const words = (data.query || '').toLowerCase()
            .replace(/\b(?:no|without) (?:attachments?|furniture|accessories)\b/g, 'standard')
            .replace(/\bmag holders?\b/g, 'mag holder')
            .trim().split(/\s+/);
          const matches = shop.products.filter(p => {
            if (!data.search) return data.filter === 'all' || data.filter === p.category;
            const terms = [p.name,p.colors,p.price,filters[p.category],
              ...p.photos.map(n => photos[n]), p.id === 'holder' ? '' : 'iwb owb kydex holsters',
              p.category === 'equipped' ? 'optic light accessories furniture' : '',
              p.category === 'holders' ? 'magazine carrier' : '',
              p.category === 'standard' ? 'plain' : ''].join(' ').toLowerCase();
            return words.every(word => terms.includes(word) ||
              (word.length > 3 && word.endsWith('s') && terms.includes(word.slice(0, -1))));
          });
          $('#results').innerHTML = matches.length ? matches.map(p => `
            <button class="listing" data-product="${p.id}">
              <img src="${asset(p.photos[0])}" alt="${photos[p.photos[0]]}">
              <span class="listing-info">
                <strong>${p.name}</strong>
                <span class="finish">${p.colors}</span>
                <span class="price">$${p.price} ${icon('arrow')}</span>
              </span>
            </button>`).join('') :
            '<div><p>No matching gear. Try a different search or browse the full collection.</p><button class="secondary" data-shop="all">View all gear</button></div>';
        }
        if (data.search) {
          $('#query').value = data.query || '';
          $('#query').oninput = e => { data.query = e.target.value; updateResults(); };
        } else {
          $('.filters').onclick = e => {
            if (!e.target.dataset.filter) return;
            data.filter = e.target.dataset.filter;
            $('.filters').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.filter === data.filter));
            updateResults();
          };
        }
        updateResults();
      },
    };
  }

  function productView({id, recommendation}) {
    const p = item(id);
    const first = p.photos[0];
    const full = cart[id] === 99;
    return {
      title: recommendation ? 'Your match' : 'Product details', size: 'wide',
      html: `<div class="product">
        <div>
          <img class="photo-view" src="${asset(first)}" alt="${photos[first]}">
          ${p.photos.length > 1 ? `<div class="thumbs">${p.photos.map((n,i) =>
            `<button data-photo="${n}" aria-pressed="${i===0}" aria-label="Show ${photos[n]}"><img src="${asset(n)}" alt=""></button>`).join('')}</div>` : ''}
        </div>
        <div class="product-info">
          <div class="eyebrow">Made to order</div>
          <h3>${p.name}</h3>
          <div class="product-amount">$${p.price}</div>
          <p>${p.description}</p>
          <p><strong>Colors</strong> · ${p.colors}</p>
          <p class="aside">Send specs with your order number after checkout. <a href="${contact}" target="_blank" rel="noopener">Check fit first</a> if unsure.</p>
          <button class="btn gold" data-add="${id}" ${full?'disabled':''}>${full?'Cart limit reached':'Add to cart'} ${icon('bag')}</button>
          <a class="original" target="_blank" href="${shop.origin}/products/${p.slug}" rel="noopener">View original shop listing ↗</a>
        </div></div>`,
    };
  }

  function finder({step,category}) {
    const option = (key,label,note) => `<button class="choice" data-pick="${key}"><span>${label}<small>${note}</small></span>${icon('arrow')}</button>`;
    const modes = {
      gear: ['What are you looking for?',
        option('attachments','Holster','For a firearm with or without attachments') +
        option('combo','Holster + mag holder','One connected setup') +
        option('holder','Mag holder only','A separate magazine holder attachment')],
      attachments: ['Does your firearm have attachments?',
        option('standard','No attachments','Standard holster') +
        option('equipped','Yes, it has accessories','For a light, optic, or another attachment')],
      colors: ['Which colors do you want?',
        option('base','Black, coyote brown, or both','Standard color options') +
        option('custom','Custom colors','Choose up to two colors for $10 more')],
    };
    const [question,choices] = modes[step || 'gear'];
    return {
      title:'Find your fit',
      html: `<h3>${question}</h3><div class="choices">${choices}</div>
        <p class="aside">This guide helps you choose a listing. <button class="inline" data-view="contact">Confirm compatibility</button> with the shop before ordering.</p>`,
      mount() {
        $('.choices').onclick = e => {
          const pick = e.target.closest('button')?.dataset.pick;
          if (!pick) return;
          if (pick === 'attachments') openView('finder',{step:'attachments'});
          else if (pick === 'standard' || pick === 'equipped') openView('finder',{step:'colors',category:pick});
          else {
            const id = category ? category + (pick === 'custom' ? '-color' : '') : pick;
            openView('product',{id,recommendation:true});
          }
        };
      },
    };
  }

  function updateCount() {
    const quantity = Object.values(cart).reduce((a,b) => a+b,0);
    $('#count').textContent = quantity;
    $('.bag').setAttribute('aria-label', `Open cart, ${quantity} ${quantity === 1 ? 'item' : 'items'}`);
  }
  function setQuantity(id, quantity) {
    if (!item(id) || quantity < 0 || quantity > 99) return;
    if (quantity) cart[id] = quantity;
    else delete cart[id];
    try { localStorage.setItem(storageKey,JSON.stringify(cart)); } catch { /* Private browsing. */ }
    updateCount();
  }
  function cartView() {
    const url = shop.checkoutURL(cart);
    if (!url) return {
      title:'Your cart', size:'cart',
      html:`<h3>Your cart is empty.</h3><p>Browse the collection or use the fit guide to get started.</p>
        <button class="btn gold" data-shop="all">Shop all gear ${icon('arrow')}</button>
        <button class="secondary" data-view="finder">Find your fit</button>`,
    };
    return {
      title:'Your cart', size:'cart',
      html:shop.lines(cart).map(p => `
        <div class="cart-line">
          <img src="${asset(p.photos[0])}" alt="">
          <div>
            <button class="line-name" data-product="${p.id}">${p.name}</button>
            <div class="adjust">
              <div class="stepper">
                <button class="icon-btn" aria-label="Decrease quantity of ${p.name}" data-change="-1" data-id="${p.id}" ${cart[p.id]===1?'disabled':''}>${icon('minus')}</button>
                <span>${cart[p.id]}</span>
                <button class="icon-btn" aria-label="Increase quantity of ${p.name}" data-change="1" data-id="${p.id}" ${cart[p.id]===99?'disabled':''}>${icon('plus')}</button>
              </div>
              <button class="remove" data-change="0" data-id="${p.id}" aria-label="Remove ${p.name}">Remove</button>
            </div>
          </div>
          <span class="line-total">$${p.price*cart[p.id]}</span>
        </div>`).join('') + `
        <div class="subtotal" aria-live="polite">Subtotal <span>$${shop.subtotal(cart)} USD</span></div>
        <p>Shipping and taxes calculated at checkout.</p>
        <p class="aside"><strong>One more step after checkout</strong><br>Send your order number, model, carry style, attachments, and colors through the <a href="${contact}" target="_blank" rel="noopener">shop contact form</a>. Your selections here include only products and quantities.</p>
        <a class="btn gold" href="${url}" id="checkout" target="_blank" rel="noopener">Checkout on Fourthwall ${icon('out')}</a>
        <button class="secondary" data-view="details">Prepare order details</button>
        <button class="secondary" data-shop="all">Continue shopping</button>`,
    };
  }

  function contactView() {
    return {
      title:'Contact the shop',
      html:`<h3>Have a question about a build?</h3>
        <p>For a fit check, include the make and model of your firearm and any attachments. For help with an existing order, include the order number.</p>
        <a class="btn gold" href="${contact}" target="_blank" rel="noopener">Open contact form ${icon('out')}</a>
        <a class="btn outline" href="https://www.facebook.com/profile.php?id=61597114905255" target="_blank" rel="noopener">${icon('facebook')} Visit Facebook</a>
        <button class="secondary" data-view="details">Prepare order details</button>`,
    };
  }

  function detailsView() {
    return {
      title:'Order details',
      html:`<p>After checkout, prepare a message to paste into the shop contact form. Your answers stay here until you copy them. Nothing is sent automatically.</p>
        <form id="specs" autocomplete="off">
          <label>Order number<input name="order" required maxlength="80" placeholder="From your confirmation email"></label>
          <label>Firearm or magazine make and model<input name="model" required maxlength="150" placeholder="Exact make, model, and generation"></label>
          <label>Carry style<select name="carry" required><option value="">Select one</option><option>Inside the waistband (IWB)</option><option>Outside the waistband (OWB)</option><option>Mag holder only</option></select></label>
          <label>Attachments, if any<input name="attachments" maxlength="180" placeholder="List the make and model of each"></label>
          <label>Color or colors<input name="colors" required maxlength="100" placeholder="Up to two colors"></label>
          <label>Additional items or notes<textarea rows="2" name="extra" maxlength="1000" placeholder="Include specs for any additional items"></textarea></label>
          <button type="submit" class="btn gold">Prepare message ${icon('arrow')}</button>
        </form>
        <div id="prepared" hidden>
          <label>Review your message<textarea id="message" rows="8" spellcheck="false"></textarea></label>
          <button id="copy" class="btn outline">Copy message</button>
          <p id="copy-status" role="status" class="success"></p>
          <a href="${contact}" class="btn gold" target="_blank" rel="noopener">Open contact form ${icon('out')}</a>
          <button class="secondary" id="edit">Edit details</button>
        </div>`,
      mount() {
        const form = $('#specs');
        const ready = $('#prepared');
        const message = $('#message');
        const status = $('#copy-status');
        form.onsubmit = e => {
          e.preventDefault();
          const data = new FormData(form);
          const get = key => data.get(key).trim();
          message.value = [
            'Stealth Craft Tactical order ' + get('order'),
            'Make and model: ' + get('model'), 'Carry: ' + get('carry'),
            'Attachments: ' + (get('attachments') || 'None'), 'Colors: ' + get('colors'), get('extra'),
          ].filter(Boolean).join('\n');
          ready.hidden = false;
          form.hidden = true;
          status.textContent = '';
          dialog.scrollTop = 0;
          message.focus();
        };
        $('#edit').onclick = () => {
          ready.hidden = true;
          form.hidden = false;
          form.elements.order.focus();
        };
        message.oninput = () => { status.textContent = ''; };
        $('#copy').onclick = async () => {
          message.select();
          try {
            await navigator.clipboard.writeText(message.value);
            status.textContent = 'Copied. Paste the message into the shop contact form and send it there.';
          } catch {
            status.textContent = 'The message is selected. Use your device’s Copy command, then paste it into the shop contact form.';
          }
        };
      },
    };
  }

  function galleryView(data) {
    const name = gallery[data.i];
    return {
      title:'From the bench', size:'wide',
      html:`<img class="viewer" alt="${photos[name]}" src="${asset(name)}">
        <div class="slide-controls">
          <button class="icon-btn" data-move="-1" aria-label="Previous photo">${icon('arrow')}</button>
          <div aria-live="polite"><span class="eyebrow">${data.i+1} / ${gallery.length}</span><p>${photos[name]}</p></div>
          <button class="icon-btn" data-move="1" aria-label="Next photo">${icon('arrow')}</button>
        </div>`,
    };
  }
  const views = {
    catalog, search: data => catalog(Object.assign(data, {search:true})),
    product:productView, cart:cartView, finder, contact:contactView,
    details:detailsView, gallery:galleryView,
  };
  function movePhoto(delta) {
    const active = stack.at(-1);
    active.data.i = (active.data.i + delta + gallery.length) % gallery.length;
    render(active,{keepFocus:true});
    $(`[data-move="${delta}"]`).focus({preventScroll:true});
  }
  document.addEventListener('keydown', e => {
    if (dialog.open) {
      if (stack.at(-1)?.type === 'gallery' && ['ArrowLeft','ArrowRight'].includes(e.key)) {
        e.preventDefault();
        movePhoto(e.key === 'ArrowRight' ? 1 : -1);
      }
    } else if (e.key === 'Escape') {
      if (!shopLinks.hidden) { showDropdown(false); drop.focus(); }
      else if (nav.classList.contains('expanded')) { showMenu(false); menu.focus(); }
    }
  });

  document.addEventListener('click', e => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const d = btn.dataset;
    if (d.shop) openView('catalog',{filter:d.shop});
    else if (d.view) openView(d.view);
    else if (d.product) openView('product',{id:d.product});
    else if (d.slide) openView('gallery',{i:Number(d.slide)});
    else if (d.move) movePhoto(Number(d.move));
    else if (d.photo) {
      const img = $('.photo-view');
      img.src = asset(d.photo);
      img.alt = photos[d.photo];
      content.querySelectorAll('[data-photo]').forEach(b => b.setAttribute('aria-pressed', b === btn));
    } else if (d.add) {
      setQuantity(d.add,(cart[d.add] || 0)+1);
      openView('cart',{},true);
    } else if (d.change) {
      const delta = Number(d.change);
      setQuantity(d.id,delta ? cart[d.id]+delta : 0);
      render(stack.at(-1),{keepFocus:true});
      const focus = $(`[data-change="${delta}"][data-id="${d.id}"]:enabled`) || $(`[data-id="${d.id}"]:enabled`) || $('.remove') || title;
      focus.focus({preventScroll:true});
    }
  });

  window.addEventListener('storage', e => {
    if (e.key !== storageKey && e.key !== null) return;
    cart = shop.parseCart(e.newValue);
    updateCount();
    if (stack.at(-1)?.type === 'cart') render(stack.at(-1));
  });
  updateCount();
})();
