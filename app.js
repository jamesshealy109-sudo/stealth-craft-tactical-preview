'use strict';

(() => {
  const $ = (s, root = document) => root.querySelector(s);
  const icon = name => `<svg class="icon" aria-hidden="true"><use href="#${name}"/></svg>`;
  const asset = name => window.previewImages?.[name] || `assets/products/${name}.webp`;
  const catalogItems = [...shop.products, ...shop.shirts];
  const item = id => catalogItems.find(p => p.id === id);
  const dialog = $('#panel');
  const content = $('#panel-body');
  const title = $('#panel-title');
  const stack = [];
  const nav = $('#navigation');
  const menu = $('.hamburger');
  const drop = $('.shop-toggle');
  const shopLinks = $('#shop-links');
  let returnFocus;
  // Demo state never leaves this tab. No store, submit, or payment endpoints.
  const cart = [];
  const escape = value => String(value ?? '').replace(/[&<>"']/g, ch =>
    ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[ch]));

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
  const samples = {
    black: {photo:'standard',name:'Black',detail:'Brass eyelets against a black shell.'},
    coyote: {photo:'coyote',name:'Coyote brown',detail:'A warm brown shell with twin black clips.'},
    purple: {photo:'purple',name:'Purple',detail:'A custom color with a fine, textured grain.'},
  };
  $('#featured-builds').innerHTML = Object.entries(samples).map(([color,s])=>`
    <article class="piece">
      <button type="button" class="piece-photo ${color}" data-slide="${gallery.indexOf(s.photo)}" aria-label="See full photo of ${photos[s.photo]}">
        <img loading="lazy" src="${asset(s.photo)}" alt="${photos[s.photo]}">${icon('plus')}
      </button>
      <h3>${s.name}</h3><p>${s.detail}</p>
      <button class="text-link" type="button" data-start="${color}" aria-label="Start a build in ${s.name}">Start with this color ${icon('arrow')}</button>
    </article>`).join('');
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

  // Use a single complete photo per side for Night Ops. Keep the original poster for zoom.
  function shirtExample(p, front=false) {
    if (p.id === 'night-ops') {
      const photo = asset(front ? 'night-ops-front' : 'night-ops-back');
      return `<span class="tee-scene night-ops${front?' front':''}" aria-hidden="true"><img class="tee-photo" width="1000" height="1000" src="${photo}" alt=""></span>`;
    }
    const art = front && p.photos[1] ? p.photos[1] : p.id;
    return `<span class="tee-scene ${front?'front ':''}${art}" aria-hidden="true"><img class="tee-print" loading="lazy" src="${asset(art)}" alt=""></span>`;
  }
  $('#shirt-list').innerHTML = shop.shirts.map(p => `
    <button class="shirt-card" data-product="${p.id}">
      <span class="tee-pair">${shirtExample(p,true)}${shirtExample(p)}</span>
      <span class="shirt-caption">
        <strong>${p.name}</strong><span class="text-link">View design ${icon('arrow')}</span>
      </span>
    </button>`).join('');

  function shirtDetail(p, data) {
    const label = p.id === 'night-ops' ? 'View original mockup' : 'View original artwork';
    return {
      title:'Graphic T-shirts', size:'wide',
      html:`<div class="product tee-detail">
        <div class="tee-viewer">
          <button class="tee-zoom" data-art="${p.id}" aria-label="${label}">${shirtExample(p,data.front)}${icon('plus')}</button>
          <div class="tee-sides" role="group" aria-label="View shirt">
            <button data-side="front" aria-pressed="${!!data.front}">Front</button>
            <button data-side="back" aria-pressed="${!data.front}">Back</button>
          </div>
        </div>
        <div class="product-info">
          <span class="eyebrow">Design preview</span>
          <h3>${p.name}</h3>
          <p>${p.description}</p>
          <p class="aside">Proposed placement on black. Sizes, pricing, and availability are still to come.</p>
          <button class="btn gold" data-art="${p.id}">${label} ${icon('plus')}</button>
          <button class="secondary" data-shop="shirts">Browse all T-shirts</button>
        </div>
      </div>`,
      mount() {
        for (const side of content.querySelectorAll('[data-side]')) {
          side.onclick = () => {
            data.front = side.dataset.side === 'front';
            $('.tee-zoom').innerHTML = shirtExample(p,data.front) + icon('plus');
            for (const option of content.querySelectorAll('[data-side]'))
              option.setAttribute('aria-pressed', option === side);
          };
        }
      },
    };
  }
  function artwork({id}) {
    const p = item(id);
    const back = `<img class="original-art" src="${asset(id)}" alt="${p.alt}">`;
    return {title:p.name, size:'wide artwork', html:p.photos[1] ? `<div class="art-pair">
      <div><span class="eyebrow">Front · Left chest</span><img class="original-art" src="${asset(p.photos[1])}" alt="${p.frontAlt}"></div>
      <div><span class="eyebrow">Back · Full graphic</span>${back}</div></div>` : back};
  }

  const filters = {all:'All gear',standard:'Standard',equipped:'With attachments',holders:'Mag holders & combos',shirts:'T-shirts'};
  function catalog(data) {
    return {
      title: data.search ? 'Search gear' : 'Shop all gear',
      size: 'wide',
      focus: data.search ? '#query' : undefined,
      html: (data.search ? `<label class="search-input">${icon('search')}<input id="query" type="search" autocomplete="off" aria-label="Search gear" placeholder="Try holster, mag holder, or T-shirt"></label>` :
        `<div class="filters" role="group" aria-label="Filter products">${Object.entries(filters).map(([id,label]) =>
          `<button data-filter="${id}" aria-pressed="${data.filter === id}">${label}</button>`).join('')}</div>`) +
        '<div class="list" id="results" aria-live="polite"></div><button id="fit-help" class="secondary" data-view="finder">Need help choosing? Find your fit</button>',
      mount() {
        function updateResults() {
          const words = (data.query || '').toLowerCase()
            .replace(/\b(?:no|without) (?:attachments?|furniture|accessories)\b/g, 'standard')
            .replace(/\bmag holders?\b/g, 'mag holder')
            .replace(/\bt[\s-]?shirts?\b/g, 'shirt')
            .trim().split(/\s+/);
          const matches = catalogItems.filter(p => {
            if (!data.search) return data.filter === 'all' || data.filter === p.category;
            const terms = (p.category === 'shirts' ?
              [p.name, p.description, p.alt, 'shirt t-shirt tee tees apparel graphic black'] :
              [p.name,p.colors,p.price,filters[p.category],
              ...p.photos.map(n => photos[n]), p.id === 'holder' ? '' : 'iwb owb kydex holsters',
              p.category === 'equipped' ? 'optic light accessories furniture' : '',
              p.category === 'holders' ? 'magazine carrier' : '',
              p.category === 'standard' ? 'plain' : '']).join(' ').toLowerCase();
            return words.every(word => terms.includes(word) ||
              (word.length > 3 && word.endsWith('s') && terms.includes(word.slice(0, -1))));
          });
          $('#fit-help').hidden = !matches.some(p=>p.category!=='shirts');
          $('#results').innerHTML = matches.length ? matches.map(p => p.category==='shirts' ? `
            <button class="listing shirt-listing" data-product="${p.id}">
              ${shirtExample(p)}
              <span class="listing-info">
                <strong>${p.name}</strong>
                <span class="finish">Design preview</span>
                <span class="price">View design ${icon('arrow')}</span>
              </span>
            </button>` : `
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

  function productView(data) {
    const {id, recommendation} = data;
    const p = item(id);
    if (p.category === 'shirts') return shirtDetail(p,data);
    const first = p.photos[0];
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
          <p class="aside">Choose your fit and finish before checkout. Each piece gets its own set of instructions.</p>
          <button class="btn gold" data-design="${id}">Customize yours ${icon('arrow')}</button>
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
    const quantity = cart.reduce((total,line) => total + line.quantity,0);
    $('#count').textContent = quantity;
    $('.bag').setAttribute('aria-label', `Open cart, ${quantity} ${quantity===1?'item':'items'}`);
  }

  const form = $('#custom');
  const kinds = {standard:'Standard holster',equipped:'Holster with attachments',combo:'Holster + mag holder',holder:'Mag holder'};
  const finishes = {black:'Black',coyote:'Coyote brown','two-tone':'Two-tone',custom:'Custom colors',pattern:'Pattern request'};
  const piece = line => shop.productFor(line.kind,line.finish);
  const fresh = () => ({kind:'standard',model:'',carry:'',draw:'',furniture:'no',attachments:'',magazine:'',finish:'black',primary:'',secondary:'',notes:'',quantity:1});
  let draft = fresh();
  let step = 0;
  let editing = -1;

  function buildDetails(line) {
    return [
      ['Exact model',line.model], ['Carry',line.carry], ['Draw',line.draw && line.draw+' hand'],
      ['Furniture',line.kind==='holder'?'':line.attachments || 'None'],
      ['Magazine',line.magazine], ['Kydex color',shop.finishLabel(line)], ['Notes',line.notes],
    ].filter(([,v])=>v);
  }
  function specs(line) {
    return `<dl class="specs">${buildDetails(line).map(([k,v]) =>
      `<div><dt>${k}</dt><dd>${escape(v)}</dd></div>`).join('')}</dl>`;
  }

  function field(key, label, placeholder, required=true) {
    return `<label>${label}<input name="${key}" maxlength="120" ${required?'required':''} value="${escape(draft[key])}" placeholder="${placeholder}"></label>`;
  }
  function radio(key, value, text, extra='') {
    const checked = draft[key] === value && !(key==='finish' && selectedSample(draft)) ? 'checked' : '';
    return `<label class="pick"><input type="radio" name="${key}" value="${value}" ${key==='finish'?'':'required'} ${checked}>
      <span>${extra}${text}</span></label>`;
  }

  function fitFields() {
    const {kind} = draft;
    const base = kind === 'equipped' ? 'standard' : kind;
    const types = {standard:'Holster', combo:kinds.combo, holder:kinds.holder};
    const furnitureCost = shop.productFor('equipped',draft.finish).price - shop.productFor('standard',draft.finish).price;
    return `<div class="build-heading"><h3>Choose your fit</h3><button type="button" id="example" class="inline">Use sample details</button></div>
      <label>What are we making?
        <select name="kind">${Object.entries(types).map(([id,label]) =>
           `<option value="${id}" ${base===id?'selected':''}>${label} · From $${shop.productFor(id,'black').price}</option>`).join('')}</select>
      </label>
      ${kind==='holder'?'':field('model','Exact firearm model','Make, model, and generation')}
      ${kind==='combo'||kind==='holder'?field('magazine','Magazine make and model','Exact magazine details'):''}
      ${kind==='holder'?'':`<fieldset><legend>Carry style</legend><div class="carry">
        ${radio('carry','IWB','Inside waistband','<b>IWB</b>')}
        ${radio('carry','OWB','Outside waistband','<b>OWB</b>')}
      </div></fieldset>
      <fieldset><legend>Draw hand</legend><div class="carry">
        ${radio('draw','Left','Left hand')}
        ${radio('draw','Right','Right hand')}
      </div></fieldset>
      <fieldset><legend>Furniture <span>(attachments)</span></legend><div class="carry">
        ${radio('furniture','no','None')}
        ${radio('furniture','yes',kind==='combo'?'Add furniture':'Add furniture +$'+furnitureCost)}
      </div></fieldset>
      ${draft.furniture==='yes'?field('attachments','Furniture make and model','List each light, optic, or other attachment'):''}`}
      <p class="form-note">Preview only. Refreshing clears your details.</p>`;
  }
  // Purple uses the existing custom-color price and order format.
  function selectedSample(line) {
    if (line.finish==='custom' && /^purple$/i.test(line.primary.trim()) && !line.secondary) return 'purple';
    return Object.hasOwn(samples,line.finish) ? line.finish : null;
  }
  function selectSample(color) {
    draft.finish = color==='purple' ? 'custom' : color;
    draft.primary = color==='purple' ? 'Purple' : '';
    draft.secondary = '';
  }
  function finishFields() {
    const custom = draft.finish === 'custom';
    const pattern = draft.finish === 'pattern';
    const extra = shop.productFor(draft.kind,'custom').price-shop.productFor(draft.kind,'black').price;
    const active = selectedSample(draft);
    return `<div class="build-heading"><h3>Choose your finish</h3></div>
      <p class="color-note">See the Kydex color on a past build. Your fit and hardware may differ.</p>
      <fieldset><legend class="sr">Kydex color</legend><div class="samples">
        ${Object.entries(samples).map(([color,s])=>`
          <button type="button" data-sample="${color}" aria-pressed="${active===color}">
            <span class="texture ${color}"><img src="${asset(s.photo)}" alt=""></span>
            <strong>${s.name}</strong>
            <small>${color==='purple' && extra?'+$'+extra:'Included'}</small>
          </button>`).join('')}
      </div></fieldset>
      <div class="special" role="group" aria-label="Other finishes">
        ${radio('finish','two-tone','Two-tone')}
        ${radio('finish','custom','Other colors'+(extra?' +$'+extra:''))}
        ${radio('finish','pattern','Pattern request')}
      </div>
      ${draft.finish==='two-tone'?'<p class="form-note">Black and coyote brown. Use the notes to tell us which color goes where.</p>':''}
      ${pattern ? '<p class="form-note">Tell us about the pattern. The maker would confirm the design and quote a final price before payment.</p>':''}
      ${custom && !active ? `<div class="duo">${field('primary','First color','Describe a color')}${field('secondary','Second color (optional)','Another color',false)}</div>` : ''}
      ${pattern ? field('primary','Pattern and colors','Describe your idea in a few words') : ''}
      <label>Notes for the maker (optional)<textarea name="notes" rows="2" maxlength="360" placeholder="Which little details would make it yours?">${escape(draft.notes)}</textarea></label>`;
  }
  function review() {
    return `<div class="build-heading"><h3>Review your piece</h3></div>
      ${specs(draft)}
      <button class="fitcheck" type="button" data-view="fitcheck">Ask the maker to check my fit</button>
      <p class="form-note">${draft.finish==='pattern'?'The starting price is an estimate. Your design needs a quote.':'Check the model and finish. These details would go straight to the maker with your order.'}</p>`;
  }

  function drawBuild(focus) {
    const product = piece(draft);
    const picture = $('#build-picture');
    const pictureName = draft.kind === 'holder' || draft.kind === 'combo' ? 'holders' : draft.kind;
    const sample = step || draft.finish!=='black' ? selectedSample(draft) : null;
    const full = $('.full-photo');
    full.hidden = !sample;
    picture.className = sample ? 'real '+sample : '';
    if (sample) {
      const {photo,name} = samples[sample];
      picture.src = asset(photo);
      picture.alt = photos[photo];
      full.dataset.slide = gallery.indexOf(photo);
      $('#build-name').textContent = step ? name : kinds[draft.kind];
      $('.build-cap .eyebrow').textContent = step ? 'From the bench · Color sample' : name+' · Color sample';
    } else {
      picture.src = $('.category[data-shop="'+pictureName+'"] img').src;
      picture.alt = kinds[draft.kind]+' category example. Actual finish varies.';
      $('#build-name').textContent = step ? finishes[draft.finish] : kinds[draft.kind];
      $('.build-cap .eyebrow').textContent = step ? 'Reference only · Finish not pictured' : 'Made to order';
    }
    $('#build-price').textContent = (draft.finish==='pattern'?'From ':'')+'$'+product.price;
    document.querySelectorAll('.progress span').forEach((el,i)=>{
      if (step === i) el.setAttribute('aria-current','step');
      else el.removeAttribute('aria-current');
    });
    form.innerHTML = [fitFields,finishFields,review][step]() + `
      ${step===1 && draft.model==='Sample compact · Model A'?'<p class="form-note">Sample fit selected. Use Back to enter your own details.</p>':''}
      <div class="build-actions">
        ${step ? '<button type="button" class="btn outline" id="previous">Back</button>':''}
        <button type="submit" class="btn gold">${step === 0 ? 'Choose Kydex color' : step === 1 ? 'Review build' : editing>=0 ? 'Update cart' : 'Add to cart'} ${icon(step===2?'bag':'arrow')}</button>
      </div>
      ${editing>=0?'<button class="secondary" type="button" id="cancel-edit">Cancel changes</button>':''}`;
    if (focus) {
      const heading = $('.build-heading h3');
      heading.tabIndex=-1;
      heading.focus({preventScroll:true});
      const target = matchMedia('(max-width:740px)').matches && step>0 ? $('.build-frame') : $('#build');
      target.scrollIntoView({block:'start'});
    }
  }
  function editLine(index, id) {
    editing=index;
    draft = index>=0 ? {...cart[index]} : fresh();
    if (id) {
      draft.kind = id.replace('-color','');
      draft.finish = id.endsWith('-color') ? 'custom' : 'black';
    }
    draft.furniture = draft.kind==='equipped' || draft.attachments ? 'yes' : 'no';
    step=0;
    if (dialog.open) {
      returnFocus=null;
      dialog.close();
    }
    drawBuild(true);
  }
  form.addEventListener('input', e => {
    const el=e.target;
    if (el.name) draft[el.name]=el.value;
    if (el.tagName==='INPUT' && el.required && el.type==='text')
      el.setCustomValidity(el.value.trim() ? '' : 'Enter a value.');
  });
  form.addEventListener('change', e => {
    const {name,value}=e.target;
    if (!['kind','finish','furniture'].includes(name)) return;
    draft[name]=value;
    if (name==='finish') draft.primary=draft.secondary='';
    if (name==='kind') {
      if (value==='holder') draft.furniture='no';
      if (value==='standard' && draft.furniture==='yes') draft.kind='equipped';
    }
    if (name==='furniture' && draft.kind!=='combo') draft.kind=value==='yes'?'equipped':'standard';
    if (draft.furniture==='no') draft.attachments='';
    drawBuild(false);
    const target = name==='kind' ? form.elements.kind : $(`input[name=${name}]:checked`, form);
    target.focus({preventScroll:true});
  });
  form.addEventListener('click',e=>{
    const button=e.target.closest('button');
    const id=button?.id;
    const sample=button?.dataset.sample;
    if (sample) {
      selectSample(sample);
      drawBuild(false);
      $(`[data-sample="${sample}"]`,form).focus({preventScroll:true});
      return;
    }
    if (id==='example') {
      if (draft.kind!=='holder') { draft.model='Sample compact · Model A'; draft.carry='IWB'; draft.draw='Right'; }
      if (draft.furniture==='yes') draft.attachments='Sample optic';
      if (draft.kind==='holder'||draft.kind==='combo') draft.magazine='Sample magazine · Model A';
      drawBuild(false);
      $('#example').focus({preventScroll:true});
    }
    if (id==='previous') { step--; drawBuild(true); }
    if (id==='cancel-edit') { draft=fresh(); step=0; editing=-1; drawBuild(false); openView('cart'); }
  });
  form.addEventListener('submit',e=>{
    e.preventDefault();
    for (const el of form.querySelectorAll('input[required]:not([type=radio])')) {
      if (!el.value.trim()) {
        el.setCustomValidity('Enter a value.');
        el.reportValidity();
        return;
      }
    }
    if (step===0) {
      if (draft.furniture==='yes' && /^(?:none|no|n\/a|[-–—])$/i.test(draft.attachments.trim())) {
        form.elements.attachments.setCustomValidity('List the furniture make and model or select None.');
        form.elements.attachments.reportValidity();
        return;
      }
      step=1; drawBuild(true); return;
    }
    const line=shop.normalize(draft);
    if (!line) { $('.build-heading h3').textContent='Check your details'; return; }
    if (step===1) { Object.assign(draft,line); step=2; drawBuild(true); return; }
    if (editing>=0) cart[editing]=line;
    else cart.push(line);
    updateCount();
    editing=-1;
    draft=fresh();
    step=0;
    drawBuild(false);
    openView('cart');
    returnFocus=$('.bag');
  });

  function cartView() {
    if (!cart.length) return {
      title:'Your cart',size:'cart',
      html:`<h3>Your cart is empty.</h3><p>Start with the fit and make the finish your own.</p>
        <button class="btn gold" data-design="standard">Build your holster ${icon('arrow')}</button>
        <button class="secondary" data-shop="all">Shop all gear</button>`,
    };
    const quote=cart.some(l=>l.finish==='pattern');
    return {
      title:'Your cart',size:'cart',
      html:cart.map((line,i)=>`
        <div class="cart-line">
          <img src="${asset(samples[selectedSample(line)]?.photo || piece(line).photos[0])}" alt="">
          <div>
            <button class="line-name" data-edit="${i}">${piece(line).name}</button>
            <p class="line-details">${escape([line.model,line.magazine,line.carry,line.draw && line.draw+' hand',
              line.kind!=='holder' && (line.attachments || 'No furniture'),shop.finishLabel(line)].filter(Boolean).join(' · '))}</p>
            <div class="adjust">
              <div class="stepper">
                <button class="icon-btn" aria-label="Decrease item ${i+1}" data-change="-1" data-id="${i}" ${line.quantity===1?'disabled':''}>${icon('minus')}</button>
                <span>${line.quantity}</span>
                <button class="icon-btn" aria-label="Increase item ${i+1}" data-change="1" data-id="${i}" ${line.quantity===99?'disabled':''}>${icon('plus')}</button>
              </div>
              <button class="remove" data-edit="${i}">Edit</button>
              <button class="remove" data-change="0" data-id="${i}">Remove</button>
            </div>
          </div>
          <span class="line-total">$${shop.subtotal([line])}</span>
        </div>`).join('') +
        `<div class="subtotal" aria-live="polite">${quote?'Starting estimate':'Subtotal'} <span>$${shop.subtotal(cart)} USD</span></div>
         <p class="aside">${quote?'A pattern needs a quote. The maker would confirm the price for this order before requesting payment.':'Each piece includes your fit and finish. This preview uses sample payment and delivery details.'}</p>
         <button class="btn gold" data-view="checkout">${quote?'Review request':'Preview checkout'} ${icon('arrow')}</button>
         <button class="secondary" data-design="standard">Build another piece</button>
         <button class="secondary" data-shop="all">Continue shopping</button>`,
    };
  }

  function summary(print=false) {
    return cart.map((line,i)=>`<article class="order-line">
      <div class="order-heading">
        <strong>${line.quantity} × ${piece(line).name}</strong><b>$${shop.subtotal([line])}</b>
      </div>
      ${specs(line)}
      ${print?'':`<button class="inline" data-edit="${i}">Edit piece</button>`}
    </article>`).join('');
  }

  function checkout() {
    const quote=cart.some(l=>l.finish==='pattern');
    return {
      title:quote?'Request preview':'Checkout preview', size:'wide checkout',
      html:`<div class="checkout-grid">
        <section>
          <div class="eyebrow">Stealth Craft Tactical</div>
          <h3>${quote?'Starting estimate':'Order subtotal'}</h3>
          <div class="total">$${shop.subtotal(cart)}<span>.00 USD</span></div>
          <p>Shipping and tax excluded from this preview.</p>
          ${summary()}
        </section>
        <section class="pay">
          <span class="demo-tag">${quote?'Maker review':'Stripe Checkout'} · Demo</span>
          <h3>${quote?'Review with the maker':'Contact & delivery'}</h3>
          <div class="mock-field">alex@example.com</div>
          <div class="mock-field">Alex Sample<br>Denver, CO · United States</div>
          ${quote?`<p>We’d check the requested pattern and confirm a price with you before taking payment.</p>`:`
            <h3>Payment method</h3>
            <div class="mock-field mock-card"><b>VISA</b> •••• 4242 <span>Sample</span></div>
            <p>In the live store, Stripe would collect your payment here. Your fit and finish would stay with the shop.</p>`}
          <button class="btn" data-view="confirmation">${quote?'Preview quote request':'Preview confirmation'} ${icon('arrow')}</button>
          <p class="fine">Sample details only. No charge or order will be made.</p>
        </section>
      </div>`,
    };
  }

  function confirmation() {
    const quote=cart.some(l=>l.finish==='pattern');
    return {title:'Preview only',html:`<div class="receipt">
      <svg class="palm" aria-hidden="true"><use href="#palmetto"/></svg>
      <h3>${quote?'Pattern request':'Sample order'} #SC-DEMO</h3>
      <p>${quote?'The maker would review your pattern and follow up with a price.':'After payment, you’d get a confirmation and the maker would receive the details for each piece.'}</p>
      <p class="aside">This is a walkthrough. Nothing was charged, submitted, or emailed.</p>
      <button class="btn gold" data-view="worksheet">View maker’s work order ${icon('arrow')}</button>
      <button class="secondary" data-finish>Finish preview</button></div>`};
  }
  function worksheet() {
    const quote=cart.some(l=>l.finish==='pattern');
    return {title:'Maker’s work order',html:`<div class="work-order">
      <div class="eyebrow">Shop copy · Demonstration</div>
      <h3>SC-DEMO &nbsp; / &nbsp; ${quote?'Quote needed':'Sample build sheet'}</h3>
      <p>Alex Sample · Denver, CO</p>
      ${summary(true)}
      <div class="subtotal">${quote?'Estimated base':'Merchandise'}<span>$${shop.subtotal(cart)}</span></div>
      <p class="aside">Preview only. No order has been sent to the workshop.</p>
      <button class="btn gold" data-finish>Finish preview</button>
    </div>`};
  }
  function contactView() {
    return {title:'Talk to the maker',html:`
      <div class="eyebrow">South Carolina, USA</div>
      <h3>Have a custom idea?</h3>
      <p>For a fit question, include your exact model and accessories. For a pattern, tell us which colors and details you have in mind.</p>
      <a class="btn gold" href="https://www.facebook.com/profile.php?id=61597114905255" target="_blank" rel="noopener">${icon('facebook')} Visit Facebook</a>
      <button class="secondary" data-design="standard">Try the builder</button>`};
  }
  // No customer details in URLs, storage or external requests. Copy is opt-in.
  function makerQuestion(type) {
    const fit = type==='fitcheck';
    const timing = type==='timing';
    const message = fit ? 'Hi, could you confirm this setup will fit and let me know your current turnaround?'
      : timing ? 'Hi, what’s your current build time? Could you estimate shipping to my area?'
      : 'Hi, could you tell me about your fit adjustment policy and how to request an adjustment?';
    const build = (fit || step===2) ? [kinds[draft.kind],...buildDetails(draft).map(([k,v])=>k+': '+v)] : [];
    const details = timing ? $('.shop-time [data-lead-time]').textContent
      : fit ? '' : $('[data-fit-policy]').textContent;
    return {
      title:fit?'Check my fit':timing?'Build time & shipping':'Fit & adjustments',
      html:`${details?`<p class="policy-copy">${escape(details)}</p>`:''}
        <p>Edit the message, then copy it into a private message to the shop on Facebook.</p>
        <textarea class="fit-message" aria-label="Question for the maker"></textarea>
        <button class="btn gold" id="copy-fit">Copy message</button>
        <p id="copy-status" role="status" aria-live="polite">Nothing has been sent.</p>
        <a class="secondary" href="https://www.facebook.com/profile.php?id=61597114905255" target="_blank" rel="noopener noreferrer">Visit the shop on Facebook ↗</a>`,
      mount() {
        const field = $('.fit-message');
        const status = $('#copy-status');
        field.value = [message,build.join('\n')].filter(Boolean).join('\n\n');
        field.rows = build.length ? 10 : 4;
        field.oninput = () => { status.textContent = 'Nothing has been sent.'; };
        $('#copy-fit').onclick = async () => {
          if (!field.value.trim()) { status.textContent='Enter a message to copy.'; field.focus(); return; }
          try {
            await navigator.clipboard.writeText(field.value);
            status.textContent='Copied. Paste the message into your conversation with the shop.';
          } catch {
            field.focus();
            field.select();
            status.textContent='Use your device’s Copy command on the selected text.';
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
    fitcheck:()=>makerQuestion('fitcheck'), timing:()=>makerQuestion('timing'), adjustment:()=>makerQuestion('adjustment'),
    catalog, search: data => catalog(Object.assign(data, {search:true})),
    product:productView, cart:cartView, finder, contact:contactView,
    checkout, confirmation, worksheet, gallery:galleryView, artwork,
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
    if (d.start && Object.hasOwn(samples,d.start)) {
      // Keep any fit answers the visitor has already entered.
      selectSample(d.start);
      step=0;
      drawBuild(true);
    }
    else if (d.shop) openView('catalog',{filter:d.shop});
    else if (d.view) openView(d.view);
    else if (d.product) openView('product',{id:d.product});
    else if (d.art) openView('artwork',{id:d.art});
    else if (d.slide) openView('gallery',{i:Number(d.slide)});
    else if (d.move) movePhoto(Number(d.move));
    else if (d.photo) {
      const img = $('.photo-view');
      img.src = asset(d.photo);
      img.alt = photos[d.photo];
      content.querySelectorAll('[data-photo]').forEach(b => b.setAttribute('aria-pressed', b === btn));
    } else if (d.design) {
      editLine(-1,d.design);
    } else if (d.edit !== undefined) {
      editLine(Number(d.edit));
    } else if (d.finish !== undefined) {
      cart.length=0;
      updateCount();
      editLine(-1);
    } else if (d.change) {
      const i = Number(d.id);
      const delta = Number(d.change);
      if (delta) cart[i].quantity+=delta;
      else {
        if (editing===i) { editing=-1; step=0; draft=fresh(); drawBuild(false); }
        if (editing>i) editing--;
        cart.splice(i,1);
      }
      if (editing===i && delta) draft.quantity=cart[i].quantity;
      updateCount();
      render(stack.at(-1),{keepFocus:true});
      const focus = $(`[data-change="${delta}"][data-id="${i}"]:enabled`) || $(`[data-id="${i}"]:enabled`) || $('.remove') || title;
      focus.focus({preventScroll:true});
    }
  });
  // A direct link for the owner walkthrough. Only prefill a fresh page.
  if (location.hash==='#finish-demo') {
    Object.assign(draft,{model:'Sample compact · Model A',carry:'IWB',draw:'Right',finish:'coyote'});
    step=1;
    window.addEventListener('load',async()=>{
      await document.fonts.ready;
      if (location.hash==='#finish-demo') $('#build').scrollIntoView({behavior:'instant'});
    },{once:true});
  }
  drawBuild(false);
  updateCount();
  // Direct walkthrough links only contain the view name, never a shopper’s details.
  function openSample() {
    if (!['#checkout-demo','#work-order-demo'].includes(location.hash)) return;
    if (!cart.length) {
      cart.push(shop.normalize({...fresh(),model:'Sample compact · Model A',carry:'IWB',draw:'Right',
        finish:'custom',primary:'Midnight blue',secondary:'Coyote brown',notes:'Coyote brown on the outside.'}));
      updateCount();
    }
    openView(location.hash === '#work-order-demo' ? 'worksheet' : 'checkout');
  }
  window.addEventListener('hashchange', () => {
    if (dialog.open) {
      dialog.addEventListener('close',openSample,{once:true});
      dialog.close();
    } else openSample();
  });
  openSample();
})();
