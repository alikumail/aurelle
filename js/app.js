/* ------------------------------------------------------------------
   Aurelle — single-page prototype (hash routing, no build step).
   Pakistan market (PKR). Works as-is on GitHub Pages.
------------------------------------------------------------------- */
(() => {
  const D = window.AURELLE;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const view = $("#view");
  const canHover = matchMedia("(hover: hover) and (pointer: fine)").matches;

  const money = (n) => "Rs " + Math.round(n).toLocaleString("en-US");
  const esc = (s = "") =>
    String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const productById = (id) => D.products.find((p) => p.id === id);
  const cardById = (id) => D.cards.find((c) => c.id === id);
  const fontById = (id) => D.fonts.find((f) => f.id === id) || D.fonts[0];
  const img = (url, w) => url.replace(/w=\d+/, "w=" + w);
  const deliveryFor = (sub) => (sub >= D.freeDeliveryOver || sub === 0 ? 0 : D.deliveryFee);

  /* ---------------- State ---------------- */
  const store = {
    get cart() {
      try { return JSON.parse(localStorage.getItem("aurelle_pk2_cart")) || []; } catch { return []; }
    },
    set cart(v) {
      try { localStorage.setItem("aurelle_pk2_cart", JSON.stringify(v)); }
      catch { toast("Storage is full. Try a smaller photo."); }
      updateCartCount();
    },
    get draft() {
      try { return JSON.parse(sessionStorage.getItem("aurelle_pk2_draft")) || {}; } catch { return {}; }
    },
    set draft(v) {
      try { sessionStorage.setItem("aurelle_pk2_draft", JSON.stringify(v)); } catch {}
    },
  };
  const blankDraft = () => ({ productId: null, metal: null, cardId: null, photo: null, to: "", message: "", from: "", font: "script" });

  /* ---------------- Router ---------------- */
  function parseHash() {
    const raw = location.hash.replace(/^#\/?/, "");
    const [path, qs] = raw.split("?");
    return { parts: path.split("/").filter(Boolean), query: new URLSearchParams(qs || "") };
  }

  const routes = {
    "": renderHome,
    shop: renderShop,
    cards: renderCards,
    product: renderProduct,
    create: renderStudio,
    checkout: renderCheckout,
    success: renderSuccess,
  };
  const afterRender = {};
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  let firstLoad = true;
  async function router() {
    const { parts, query } = parseHash();
    const key = routes[parts[0] || ""] ? parts[0] || "" : "";
    closeMenus();
    if (!firstLoad) {
      view.classList.add("is-leaving");
      await wait(260);
    }
    view.innerHTML = routes[key](parts, query) || "";
    document.body.dataset.route = key || "home";
    window.scrollTo({ top: 0, behavior: "instant" });
    view.classList.remove("is-leaving");
    view.classList.add("is-entering");
    requestAnimationFrame(() => requestAnimationFrame(() => view.classList.remove("is-entering")));
    afterRender[key]?.(parts, query);
    initReveal();
    initTilt();
    markActiveNav(key);
    firstLoad = false;
  }

  function markActiveNav(key) {
    $$(".nav a, .mobile-menu a, .tabbar a").forEach((a) => {
      const href = a.getAttribute("href").split("?")[0];
      a.classList.toggle("active", href === "#/" + key);
    });
  }

  /* ---------------- Shared components ---------------- */
  const productCard = (p, i = 0) => `
    <a class="pcard reveal" style="--d:${(i % 4) * 70}ms" href="#/product/${p.id}">
      <div class="pcard__media ${p.contain ? "is-contain" : ""}">
        <img src="${img(p.img, 700)}" alt="${esc(p.name)}" loading="lazy" />
        ${p.tag ? `<span class="pill">${p.tag}</span>` : ""}
        <span class="pcard__cta">Personalise &rarr;</span>
      </div>
      <div class="pcard__info">
        <div>
          <h3>${esc(p.name)}</h3>
          <p>${esc(p.material)}</p>
        </div>
        <span class="price">${money(p.price)}</span>
      </div>
    </a>`;

  const cardTile = (c, i = 0, href) => `
    <a class="ctile reveal" style="--d:${(i % 3) * 80}ms" href="${href || "#/create?c=" + c.id}">
      <div class="ctile__card tilt">
        <img src="${img(c.img, 700)}" alt="${esc(c.name)}" loading="lazy" />
        <div class="ctile__overlay"><span class="ctile__title">${esc(c.title)}</span></div>
        <span class="ctile__shine"></span>
      </div>
      <div class="ctile__info">
        <h3>${esc(c.name)}</h3>
        <p>${c.occasion} · Free with every piece</p>
      </div>
    </a>`;

  /* The greeting card (front + inside). */
  function greetingCard(d, { size = "lg", flipped = false } = {}) {
    const c = cardById(d.cardId) || D.cards[0];
    const f = fontById(d.font);
    return `
      <div class="gcard gcard--${size} ${flipped ? "is-flipped" : ""}" style="--ink:${c.ink}">
        <div class="gcard__inner">
          <div class="gcard__face gcard__front">
            <img src="${img(c.img, size === "sm" ? 500 : 900)}" alt="" />
            <div class="gcard__veil"></div>
            <div class="gcard__front-text">
              <span class="gcard__eyebrow">${d.to ? "For " + esc(d.to) : c.occasion}</span>
              <span class="gcard__title">${esc(c.title)}</span>
            </div>
            <span class="gcard__brand">Aurelle</span>
          </div>
          <div class="gcard__face gcard__inside">
            <div class="gcard__photo ${d.photo ? "has-photo" : ""}">
              ${d.photo ? `<img src="${d.photo}" alt="Your photo" />` : `<span>Your photo</span>`}
            </div>
            <div class="gcard__msg" style="font-family:${f.css}" data-font="${f.id}">
              ${d.to ? `<span class="gcard__to">Dear ${esc(d.to)},</span>` : ""}
              <p>${d.message ? esc(d.message).replace(/\n/g, "<br>") : `<em class="muted">Your message will appear here.</em>`}</p>
              ${d.from ? `<span class="gcard__from">— ${esc(d.from)}</span>` : ""}
            </div>
          </div>
        </div>
      </div>`;
  }

  /* ---------------- HOME ---------------- */
  function renderHome() {
    const featured = D.products.slice(0, 8);
    return `
    <section class="hero">
      <div class="hero__copy">
        <p class="eyebrow reveal">Premium fashion jewelry · Made for Pakistan</p>
        <h1 class="hero__title">
          <span class="line"><span>Jewelry that</span></span>
          <span class="line"><span>arrives with</span></span>
          <span class="line"><span><em>your words.</em></span></span>
        </h1>
        <p class="hero__lead reveal" style="--d:500ms">For Eid, shaadi, birthdays or just because. Choose a piece they'll treasure, then add a card with your favourite photo and a message in your own voice.</p>
        <div class="hero__ctas reveal" style="--d:650ms">
          <a class="btn btn--dark" href="#/shop">Start with a piece</a>
          <a class="btn btn--ghost" href="#/cards">Start with a card</a>
        </div>
        <div class="hero__stats reveal" style="--d:800ms">
          <div><strong>4.9★</strong><span>8,000+ reviews</span></div>
          <div><strong>COD</strong><span>across Pakistan</span></div>
          <div><strong>48h</strong><span>dispatch</span></div>
        </div>
      </div>
      <div class="hero__visual">
        <div class="hero__img"><img src="${D.media.hero}" alt="A stack of gold-tone bangles" /></div>
        <div class="hero__float hero__float--card">
          ${greetingCard({ cardId: "eid", to: "Ayesha", message: "Eid Mubarak, jaan! May this year bring you endless barakah.", from: "Hamza", font: "script", photo: D.media.lifestyle }, { size: "sm", flipped: true })}
        </div>
        <div class="hero__float hero__float--product">
          <img src="assets/gold-bangle.jpg" alt="" />
          <div><span>${productById("gold-wrap-bangle").name}</span><strong>${money(productById("gold-wrap-bangle").price)}</strong></div>
        </div>
      </div>
    </section>

    <section class="occasions">
      <div class="section-head reveal">
        <p class="eyebrow">Shop by occasion</p>
        <h2>What are you celebrating?</h2>
      </div>
      <div class="occ-row reveal">
        ${D.cards.map((c) => `
          <a class="occ" href="#/create?c=${c.id}">
            <span class="occ__img"><img src="${img(c.img, 240)}" alt="" loading="lazy" /></span>
            <span>${c.occasion}</span>
          </a>`).join("")}
      </div>
    </section>

    <section class="entry">
      <div class="section-head reveal">
        <p class="eyebrow">Two ways to begin</p>
        <h2>Where would you like to start?</h2>
      </div>
      <div class="entry__grid">
        <a class="entry__tile reveal" href="#/shop">
          <img src="${D.media.detail}" alt="" loading="lazy" />
          <div class="entry__content">
            <span class="entry__num">01</span>
            <h3>Choose the jewelry</h3>
            <p>Rings, necklaces, jhumkas, bangles and bridal sets in gold, silver and rose-gold tones.</p>
            <span class="link-arrow">Browse jewelry <i>&rarr;</i></span>
          </div>
        </a>
        <a class="entry__tile reveal" style="--d:120ms" href="#/cards">
          <img src="${D.media.cardsTile}" alt="Soft pink blossoms against a pale sky" loading="lazy" />
          <div class="entry__content">
            <span class="entry__num">02</span>
            <h3>Choose the card</h3>
            <p>Pick an occasion like Eid or a shaadi, add your photo and message, then pair it with a piece.</p>
            <span class="link-arrow">Browse cards <i>&rarr;</i></span>
          </div>
        </a>
      </div>
    </section>

    <section class="steps">
      <div class="section-head reveal">
        <p class="eyebrow">How it works</p>
        <h2>A gift in three quiet steps</h2>
      </div>
      <div class="steps__grid">
        ${[
          ["Select", "Find the piece, or the card, that feels like them."],
          ["Personalise", "Upload one photo and write a message straight from the heart."],
          ["Deliver", "We pack the jewelry and your printed card in our signature box, anywhere in Pakistan."],
        ].map(([t, p], i) => `
          <div class="step reveal" style="--d:${i * 120}ms">
            <span class="step__n">0${i + 1}</span>
            <h3>${t}</h3><p>${p}</p>
          </div>`).join("")}
      </div>
    </section>

    <section class="featured">
      <div class="section-head section-head--row reveal">
        <div><p class="eyebrow">The collection</p><h2>Pieces made to be given</h2></div>
        <a class="link-arrow" href="#/shop">View all <i>&rarr;</i></a>
      </div>
      <div class="grid grid--4">${featured.map(productCard).join("")}</div>
    </section>

    <section class="card-strip">
      <div class="section-head section-head--row reveal">
        <div><p class="eyebrow">Card templates</p><h2>Every occasion, your way</h2></div>
        <a class="link-arrow" href="#/cards">All cards <i>&rarr;</i></a>
      </div>
      <div class="hscroll">${D.cards.map(cardTile).join("")}</div>
    </section>

    <section class="banner">
      <div class="banner__img parallax" data-speed="0.12"><img src="${D.media.bridal}" alt="" loading="lazy" /></div>
      <div class="banner__copy reveal">
        <p class="eyebrow">The Shaadi Edit</p>
        <h2>“It wasn’t the jhumkas that made her cry. It was the card.”</h2>
        <a class="btn btn--light" href="#/shop?cat=Bridal">Shop bridal</a>
      </div>
    </section>

    <section class="trust">
      ${[
        ["Cash on Delivery", "Pay when it reaches your door"],
        ["Free delivery", `On orders over ${money(D.freeDeliveryOver)}`],
        ["Tarnish-resistant", "Waterproof 316L stainless steel"],
        ["Hypoallergenic", "Nickel-free, gentle on sensitive skin"],
      ].map(([t, p], i) => `<div class="trust__item reveal" style="--d:${i * 80}ms"><strong>${t}</strong><span>${p}</span></div>`).join("")}
    </section>`;
  }

  /* ---------------- SHOP ---------------- */
  function renderShop(_, q) {
    const cat = q.get("cat") || "All";
    const list = cat === "All" ? D.products : D.products.filter((p) => p.category === cat);
    return `
    <section class="page-head">
      <p class="eyebrow reveal">Step 1 · Choose the jewelry</p>
      <h1 class="reveal" style="--d:80ms">The Collection</h1>
      <p class="reveal" style="--d:160ms">Every piece comes with a free personalised card.</p>
    </section>
    <div class="filters">
      ${D.categories.map((c) => `<a href="#/shop${c === "All" ? "" : "?cat=" + c}" class="chip ${c === cat ? "is-active" : ""}">${c}</a>`).join("")}
    </div>
    <section class="shop">
      <div class="grid grid--3">${list.map(productCard).join("")}</div>
    </section>`;
  }

  /* ---------------- CARDS ---------------- */
  function renderCards() {
    const p = productById(store.draft.productId);
    return `
    <section class="page-head">
      <p class="eyebrow reveal">${p ? "Step 2 · Pair a card with your " + esc(p.name) : "Start with a card"}</p>
      <h1 class="reveal" style="--d:80ms">Card Templates</h1>
      <p class="reveal" style="--d:160ms">Choose a design, then add your photo and a message inside.</p>
    </section>
    <section class="shop">
      <div class="grid grid--3 grid--cards">${D.cards.map((c, i) => cardTile(c, i, `#/create?c=${c.id}${p ? "&p=" + p.id : ""}`)).join("")}</div>
    </section>`;
  }

  /* ---------------- PRODUCT ---------------- */
  function renderProduct(parts) {
    const p = productById(parts[1]);
    if (!p) return `<section class="page-head empty"><h1>Piece not found</h1><a class="btn btn--dark" href="#/shop">Back to shop</a></section>`;
    const related = D.products.filter((x) => x.category === p.category && x.id !== p.id).slice(0, 3);
    const more = related.length ? related : D.products.filter((x) => x.id !== p.id).slice(0, 3);
    return `
    <section class="pdp">
      <div class="pdp__media reveal">
        <div class="zoom ${p.contain ? "is-contain" : ""}" id="zoom"><img src="${img(p.img, 1400)}" alt="${esc(p.name)}" /></div>
      </div>
      <div class="pdp__info">
        <a class="crumb reveal" href="#/shop?cat=${p.category}">&larr; ${p.category}</a>
        ${p.tag ? `<span class="pill pill--inline reveal">${p.tag}</span>` : ""}
        <h1 class="reveal" style="--d:60ms">${esc(p.name)}</h1>
        <p class="pdp__price reveal" style="--d:120ms">${money(p.price)} <small>incl. GST</small></p>
        <p class="pdp__desc reveal" style="--d:180ms">${esc(p.desc)}</p>
        <p class="pdp__material reveal" style="--d:200ms"><span>Material</span>${esc(p.material)}</p>
        <div class="reveal" style="--d:240ms">
          <p class="label">Colour</p>
          <div class="chips" id="metalChips">
            ${p.metal.map((m, i) => `<button class="chip ${i === 0 ? "is-active" : ""}" data-metal="${esc(m)}">${esc(m)}</button>`).join("")}
          </div>
        </div>
        <div class="pdp__perks reveal" style="--d:300ms">
          <div>✦ Free personalised card</div>
          <div>✦ Cash on Delivery available</div>
          <div>✦ Free delivery over ${money(D.freeDeliveryOver)}</div>
          <div>✦ 7-day exchange, hassle-free</div>
        </div>
        <button class="btn btn--dark btn--block reveal personalise-btn" style="--d:360ms">Personalise the card &rarr;</button>
        <p class="hint reveal" style="--d:420ms">Next: choose a card design, add a photo and your message.</p>
      </div>
    </section>
    <section class="featured">
      <div class="section-head reveal"><p class="eyebrow">You may also love</p><h2>More to treasure</h2></div>
      <div class="grid grid--3">${more.map(productCard).join("")}</div>
    </section>
    <div class="mbar">
      <div class="mbar__info"><small>${esc(p.name)}</small><strong>${money(p.price)}</strong></div>
      <button class="btn btn--dark personalise-btn">Personalise &rarr;</button>
    </div>`;
  }
  afterRender.product = (parts) => {
    const p = productById(parts[1]);
    if (!p) return;
    let metal = p.metal[0];
    $$("#metalChips .chip").forEach((b) =>
      b.addEventListener("click", () => {
        $$("#metalChips .chip").forEach((x) => x.classList.toggle("is-active", x === b));
        metal = b.dataset.metal;
      })
    );
    $$(".personalise-btn").forEach((b) =>
      b.addEventListener("click", () => {
        store.draft = { ...blankDraft(), ...store.draft, productId: p.id, metal };
        location.hash = `#/create?p=${p.id}`;
      })
    );
    if (canHover) {
      const z = $("#zoom");
      z.addEventListener("mousemove", (e) => {
        const r = z.getBoundingClientRect();
        z.style.setProperty("--x", ((e.clientX - r.left) / r.width) * 100 + "%");
        z.style.setProperty("--y", ((e.clientY - r.top) / r.height) * 100 + "%");
      });
    }
  };

  /* ---------------- GIFT STUDIO ---------------- */
  function renderStudio(_, q) {
    const d = { ...blankDraft(), ...store.draft };
    if (q.get("p") && productById(q.get("p"))) {
      if (d.productId !== q.get("p")) d.metal = null;
      d.productId = q.get("p");
    }
    if (q.get("c") && cardById(q.get("c"))) d.cardId = q.get("c");
    if (!d.cardId) d.cardId = D.cards[0].id;
    const p = productById(d.productId);
    if (p && !d.metal) d.metal = p.metal[0];
    store.draft = d;

    return `
    <section class="studio">
      <div class="studio__head">
        <p class="eyebrow">Gift Studio</p>
        <h1>Create your gift</h1>
      </div>
      <div class="studio__stage">
        <div class="stage">
          <div class="stage__glow"></div>
          <div id="cardPreview">${greetingCard(d, { flipped: !!(d.message || d.photo) })}</div>
        </div>
        <div class="stage__controls">
          <button class="chip is-active" data-side="front">Front</button>
          <button class="chip" data-side="inside">Inside</button>
        </div>
        <div class="stage__piece" id="stagePiece"></div>
      </div>

      <div class="studio__panel">
        <div class="sstep" id="step1">
          <div class="sstep__head"><span class="sstep__n">1</span><h3>Your piece</h3><span class="sstep__val" id="pieceVal"></span></div>
          <div class="pick-row" id="pieceRow">
            ${D.products.map((x) => `
              <button class="pick ${x.id === d.productId ? "is-active" : ""} ${x.contain ? "is-contain" : ""}" data-id="${x.id}" aria-label="${esc(x.name)}">
                <img src="${img(x.img, 300)}" alt="" loading="lazy" />
              </button>`).join("")}
          </div>
          <div class="chips" id="metalRow"></div>
        </div>

        <div class="sstep" id="step2">
          <div class="sstep__head"><span class="sstep__n">2</span><h3>Card design</h3><span class="sstep__val" id="cardVal"></span></div>
          <div class="pick-row pick-row--cards" id="cardRow">
            ${D.cards.map((c) => `
              <button class="pick pick--card ${c.id === d.cardId ? "is-active" : ""}" data-id="${c.id}" aria-label="${esc(c.name)}">
                <img src="${img(c.img, 300)}" alt="" loading="lazy" />
                <span>${c.occasion}</span>
              </button>`).join("")}
          </div>
        </div>

        <div class="sstep" id="step3">
          <div class="sstep__head"><span class="sstep__n">3</span><h3>Personalise</h3></div>

          <label class="drop ${d.photo ? "has-photo" : ""}" id="drop">
            <input type="file" accept="image/*" id="photoInput" hidden />
            <div class="drop__thumb" id="dropThumb">${d.photo ? `<img src="${d.photo}" alt="" />` : ""}</div>
            <div class="drop__text">
              <strong id="dropTitle">${d.photo ? "Photo added" : "Upload one photo"}</strong>
              <span>Tap to choose from your gallery or camera</span>
            </div>
            <button type="button" class="drop__remove" id="removePhoto" ${d.photo ? "" : "hidden"}>Remove</button>
          </label>

          <div class="field-row">
            <label class="field"><span>To</span><input id="toInput" maxlength="30" placeholder="e.g. Ayesha" value="${esc(d.to)}" autocomplete="off" /></label>
            <label class="field"><span>From</span><input id="fromInput" maxlength="30" placeholder="e.g. Hamza" value="${esc(d.from)}" autocomplete="off" /></label>
          </div>
          <label class="field">
            <span>Your message <em id="msgCount">${d.message.length}/220</em></span>
            <textarea id="msgInput" rows="4" maxlength="220" placeholder="Write something from the heart…">${esc(d.message)}</textarea>
          </label>
          <p class="label label--tight">Need inspiration?</p>
          <div class="suggest" id="suggest">
            ${D.messageIdeas.map((s) => `<button type="button" class="chip chip--sm">${esc(s)}</button>`).join("")}
          </div>
          <p class="label">Handwriting</p>
          <div class="chips" id="fontRow">
            ${D.fonts.map((f) => `<button class="chip ${f.id === d.font ? "is-active" : ""}" data-font="${f.id}" style="font-family:${f.css}">${f.label}</button>`).join("")}
          </div>
        </div>

        <div class="summary">
          <div class="summary__rows" id="summaryRows"></div>
          <button class="btn btn--dark btn--block add-btn">Add gift to bag</button>
        </div>
      </div>
    </section>

    <div class="mbar mbar--studio">
      <button class="mbar__preview" id="openPreview" aria-label="Preview card">
        <span class="mbar__thumb" id="mbarThumb"></span>
        <span>Preview</span>
      </button>
      <div class="mbar__info"><small>Total</small><strong id="mbarTotal">—</strong></div>
      <button class="btn btn--dark add-btn">Add to bag</button>
    </div>

    <div class="sheet" id="previewSheet" aria-hidden="true">
      <div class="sheet__body">
        <button class="sheet__close" id="closePreview" aria-label="Close preview">✕</button>
        <div id="sheetCard"></div>
        <div class="stage__controls" id="sheetControls">
          <button class="chip" data-side="front">Front</button>
          <button class="chip" data-side="inside">Inside</button>
        </div>
        <p class="hint">Tap the card to turn it over</p>
      </div>
    </div>`;
  }

  afterRender.create = () => {
    const get = () => ({ ...blankDraft(), ...store.draft });
    const set = (patch, { flip } = {}) => {
      const d = { ...get(), ...patch };
      store.draft = d;
      refresh(d, flip);
    };

    const sheet = $("#previewSheet");
    const syncSheetChips = (flipped) =>
      $$("#sheetControls .chip").forEach((b) => b.classList.toggle("is-active", (b.dataset.side === "inside") === flipped));
    const renderSheet = (d, flipped) => {
      $("#sheetCard").innerHTML = greetingCard(d, { size: "sheet", flipped });
      syncSheetChips(flipped);
    };

    const refresh = (d, flip) => {
      const wasFlipped = $("#cardPreview .gcard")?.classList.contains("is-flipped");
      const flipped = flip === undefined ? wasFlipped : flip === "inside";
      $("#cardPreview").innerHTML = greetingCard(d, { flipped });
      $$(".studio__stage .stage__controls .chip").forEach((b) => b.classList.toggle("is-active", (b.dataset.side === "inside") === flipped));

      const p = productById(d.productId);
      const c = cardById(d.cardId);
      $("#pieceVal").textContent = p ? p.name : "Choose one";
      $("#cardVal").textContent = c ? c.name : "";
      $("#metalRow").innerHTML = p
        ? p.metal.map((m) => `<button class="chip chip--sm ${m === d.metal ? "is-active" : ""}" data-metal="${esc(m)}">${esc(m)}</button>`).join("")
        : `<p class="hint">Select a piece above to continue.</p>`;
      $("#stagePiece").innerHTML = p
        ? `<div class="mini-piece ${p.contain ? "is-contain" : ""}"><img src="${img(p.img, 200)}" alt="" /><div><span>${esc(p.name)}</span><small>${esc(d.metal || "")}</small></div><strong>${money(p.price)}</strong></div>`
        : `<div class="mini-piece mini-piece--empty">No piece selected yet</div>`;
      $("#step1").classList.toggle("needs", !p);
      const total = p ? p.price : 0;
      $("#summaryRows").innerHTML = `
        <div><span>${p ? esc(p.name) : "Jewelry"}</span><span>${p ? money(p.price) : "—"}</span></div>
        <div><span>Personalised card · ${c ? esc(c.name) : ""}</span><span class="free">Free</span></div>
        <div><span>Delivery</span><span class="free">${p ? (deliveryFor(total) ? money(deliveryFor(total)) : "Free") : "—"}</span></div>
        <div class="summary__total"><span>Total</span><span>${p ? money(total + deliveryFor(total)) : "—"}</span></div>`;
      $("#mbarTotal").textContent = p ? money(total + deliveryFor(total)) : "Choose a piece";
      $("#mbarThumb").innerHTML = d.photo ? `<img src="${d.photo}" alt="" />` : `<img src="${img(c.img, 120)}" alt="" />`;
      if (sheet.classList.contains("is-open")) renderSheet(d, flipped);
    };

    // Piece
    $("#pieceRow").addEventListener("click", (e) => {
      const b = e.target.closest(".pick");
      if (!b) return;
      $$("#pieceRow .pick").forEach((x) => x.classList.toggle("is-active", x === b));
      const p = productById(b.dataset.id);
      set({ productId: p.id, metal: p.metal[0] });
    });
    $("#metalRow").addEventListener("click", (e) => {
      const b = e.target.closest("[data-metal]");
      if (b) set({ metal: b.dataset.metal });
    });
    // Card design
    $("#cardRow").addEventListener("click", (e) => {
      const b = e.target.closest(".pick");
      if (!b) return;
      $$("#cardRow .pick").forEach((x) => x.classList.toggle("is-active", x === b));
      set({ cardId: b.dataset.id }, { flip: "front" });
    });
    // Flip controls
    $$(".studio__stage .stage__controls .chip").forEach((b) =>
      b.addEventListener("click", () => refresh(get(), b.dataset.side))
    );
    $("#cardPreview").addEventListener("click", () => {
      const flipped = $("#cardPreview .gcard").classList.contains("is-flipped");
      refresh(get(), flipped ? "front" : "inside");
    });
    // Text
    const bindText = (sel, key, flip) =>
      $(sel).addEventListener("input", (e) => {
        if (key === "message") $("#msgCount").textContent = `${e.target.value.length}/220`;
        set({ [key]: e.target.value }, { flip });
      });
    bindText("#toInput", "to");
    bindText("#fromInput", "from", "inside");
    bindText("#msgInput", "message", "inside");
    $("#suggest").addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      $("#msgInput").value = b.textContent;
      $("#msgCount").textContent = `${b.textContent.length}/220`;
      set({ message: b.textContent }, { flip: "inside" });
    });
    $("#fontRow").addEventListener("click", (e) => {
      const b = e.target.closest("[data-font]");
      if (!b) return;
      $$("#fontRow .chip").forEach((x) => x.classList.toggle("is-active", x === b));
      set({ font: b.dataset.font }, { flip: "inside" });
    });

    // Photo upload
    const drop = $("#drop");
    const handleFile = async (file) => {
      if (!file || !file.type.startsWith("image/")) return toast("Please choose an image file.");
      $("#dropTitle").textContent = "Processing…";
      try {
        const url = await downscale(file, 900);
        drop.classList.add("has-photo");
        $("#dropThumb").innerHTML = `<img src="${url}" alt="" />`;
        $("#dropTitle").textContent = "Photo added";
        $("#removePhoto").hidden = false;
        set({ photo: url }, { flip: "inside" });
        if (innerWidth <= 900) toast("Photo added. Tap Preview to see your card.");
      } catch {
        $("#dropTitle").textContent = "Upload one photo";
        toast("Couldn't read that image. Try another.");
      }
    };
    $("#photoInput").addEventListener("change", (e) => handleFile(e.target.files[0]));
    ["dragenter", "dragover"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add("is-over"); }));
    ["dragleave", "drop"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove("is-over"); }));
    drop.addEventListener("drop", (e) => handleFile(e.dataTransfer.files[0]));
    $("#removePhoto").addEventListener("click", (e) => {
      e.preventDefault();
      drop.classList.remove("has-photo");
      $("#dropThumb").innerHTML = "";
      $("#dropTitle").textContent = "Upload one photo";
      $("#removePhoto").hidden = true;
      $("#photoInput").value = "";
      set({ photo: null });
    });

    // Desktop stage tilt
    if (canHover) {
      const stage = $(".stage");
      stage.addEventListener("mousemove", (e) => {
        const r = stage.getBoundingClientRect();
        stage.style.setProperty("--rx", `${-((e.clientY - r.top) / r.height - 0.5) * 10}deg`);
        stage.style.setProperty("--ry", `${((e.clientX - r.left) / r.width - 0.5) * 14}deg`);
      });
      stage.addEventListener("mouseleave", () => { stage.style.setProperty("--rx", "0deg"); stage.style.setProperty("--ry", "0deg"); });
    }

    // Mobile preview sheet
    const openSheet = () => {
      const d = get();
      const inside = !!(d.message || d.photo);
      renderSheet(d, false);
      sheet.classList.add("is-open");
      sheet.setAttribute("aria-hidden", "false");
      document.body.classList.add("sheet-open");
      if (inside) setTimeout(() => { $("#sheetCard .gcard")?.classList.add("is-flipped"); syncSheetChips(true); }, 450);
    };
    const closeSheet = () => {
      sheet.classList.remove("is-open");
      sheet.setAttribute("aria-hidden", "true");
      document.body.classList.remove("sheet-open");
    };
    $("#openPreview").addEventListener("click", openSheet);
    $("#closePreview").addEventListener("click", closeSheet);
    sheet.addEventListener("click", (e) => { if (e.target === sheet) closeSheet(); });
    $("#sheetCard").addEventListener("click", () => {
      const g = $("#sheetCard .gcard");
      g.classList.toggle("is-flipped");
      syncSheetChips(g.classList.contains("is-flipped"));
    });
    $$("#sheetControls .chip").forEach((b) =>
      b.addEventListener("click", () => {
        const g = $("#sheetCard .gcard");
        g.classList.toggle("is-flipped", b.dataset.side === "inside");
        syncSheetChips(b.dataset.side === "inside");
      })
    );

    // Add to bag
    $$(".add-btn").forEach((btn) => btn.addEventListener("click", () => {
      const d = get();
      if (!d.productId) {
        $("#step1").scrollIntoView({ behavior: "smooth", block: "center" });
        shake($("#step1"));
        return toast("Choose a piece of jewelry first.");
      }
      if (!d.message.trim()) {
        $("#msgInput").scrollIntoView({ behavior: "smooth", block: "center" });
        setTimeout(() => $("#msgInput").focus({ preventScroll: true }), 400);
        shake($("#step3"));
        return toast("Add a message for the card.");
      }
      if (!d.photo && !confirm("You haven't added a photo. Add to bag without one?")) return;
      store.cart = [...store.cart, { uid: Date.now().toString(36), qty: 1, ...d }];
      closeSheet();
      flyToCart(innerWidth > 900 ? $("#cardPreview .gcard") : $("#mbarThumb"));
      store.draft = { ...blankDraft(), cardId: d.cardId };
      setTimeout(() => { openDrawer(); toast("Gift added to your bag ✦"); }, 750);
    }));

    refresh(get(), get().message || get().photo ? "inside" : "front");
    if (!get().productId) setTimeout(() => $("#step1").classList.add("pulse"), 600);
  };

  /* ---------------- CHECKOUT ---------------- */
  function orderSummary(cart) {
    const sub = subtotal();
    const del = deliveryFor(sub);
    return `
      ${cart.map((it) => lineItem(it, false)).join("")}
      <div class="summary__rows">
        <div><span>Subtotal</span><span>${money(sub)}</span></div>
        <div><span>Personalised cards</span><span class="free">Free</span></div>
        <div><span>Delivery</span><span class="free">${del ? money(del) : "Free"}</span></div>
        <div class="summary__total"><span>Total</span><span>${money(sub + del)}</span></div>
        <small class="muted">All prices in PKR, inclusive of GST.</small>
      </div>`;
  }

  function renderCheckout() {
    const cart = store.cart;
    if (!cart.length) return `
      <section class="page-head empty">
        <h1>Your bag is empty</h1>
        <p>Start with a piece or a card and we'll guide you from there.</p>
        <div class="hero__ctas"><a class="btn btn--dark" href="#/shop">Shop jewelry</a><a class="btn btn--ghost" href="#/cards">Browse cards</a></div>
      </section>`;
    const sub = subtotal();
    const total = sub + deliveryFor(sub);
    return `
    <section class="checkout">
      <details class="checkout__mobile-summary">
        <summary><span>Show order summary</span><strong>${money(total)}</strong></summary>
        <div class="checkout__mobile-body">${orderSummary(cart)}</div>
      </details>

      <form class="checkout__form" id="checkoutForm" novalidate>
        <p class="eyebrow">Secure checkout · Demo</p>
        <h1>Checkout</h1>

        <h3>Contact</h3>
        <label class="field"><span>Mobile number</span>
          <div class="phone"><span>+92</span><input required name="phone" type="tel" inputmode="numeric" autocomplete="tel-national" value="300 1234567" /></div>
        </label>
        <label class="field"><span>Email (optional)</span><input name="email" type="email" inputmode="email" autocomplete="email" placeholder="you@example.com" /></label>

        <h3>Deliver to</h3>
        <label class="field"><span>Full name</span><input required name="fullname" autocomplete="name" value="Ayesha Khan" /></label>
        <label class="field"><span>Address</span><input required name="addr" autocomplete="street-address" value="House 12, Street 5, DHA Phase 6" /></label>
        <div class="field-row">
          <label class="field"><span>City</span>
            <select required name="city">${D.cities.map((c) => `<option ${c === "Lahore" ? "selected" : ""}>${c}</option>`).join("")}</select>
          </label>
          <label class="field"><span>Postal code</span><input name="zip" inputmode="numeric" value="54792" /></label>
        </div>
        <label class="check"><input type="checkbox" name="gift" checked /> <span>This is a gift: hide prices on the packing slip</span></label>

        <h3>Payment</h3>
        <div class="pay" id="payOptions">
          ${D.payments.map((m, i) => `
            <label class="pay__opt ${i === 0 ? "is-active" : ""}">
              <input type="radio" name="pay" value="${m.id}" ${i === 0 ? "checked" : ""} />
              <span class="pay__radio"></span>
              <span class="pay__text"><strong>${m.label}</strong><small>${m.note}</small></span>
            </label>`).join("")}
        </div>
        <div class="pay__extra" id="payExtra"></div>
        <p class="hint">Prototype only. No payment is taken and no data leaves your browser.</p>

        <button class="btn btn--dark btn--block" id="placeOrder"><span>Place order · ${money(total)}</span></button>
      </form>

      <aside class="checkout__summary">
        <h3>Order summary</h3>
        ${orderSummary(cart)}
      </aside>
    </section>`;
  }
  afterRender.checkout = () => {
    const form = $("#checkoutForm");
    if (!form) return;
    const extras = {
      cod: `<div class="note">💵 Please keep the exact amount ready. Our rider will call before arriving.</div>`,
      card: `
        <label class="field"><span>Card number</span><input required name="cc" inputmode="numeric" autocomplete="cc-number" value="4242 4242 4242 4242" /></label>
        <div class="field-row">
          <label class="field"><span>Expiry</span><input required name="exp" inputmode="numeric" autocomplete="cc-exp" value="12 / 29" /></label>
          <label class="field"><span>CVC</span><input required name="cvc" inputmode="numeric" autocomplete="cc-csc" value="123" /></label>
        </div>`,
      jazzcash: `<label class="field"><span>JazzCash mobile account</span><div class="phone"><span>+92</span><input required name="wallet" type="tel" inputmode="numeric" value="300 1234567" /></div></label><div class="note">You'll get a prompt on your phone to approve the payment.</div>`,
      easypaisa: `<label class="field"><span>Easypaisa mobile account</span><div class="phone"><span>+92</span><input required name="wallet" type="tel" inputmode="numeric" value="345 1234567" /></div></label><div class="note">You'll get a prompt on your phone to approve the payment.</div>`,
      bank: `<div class="note">🏦 We'll send our bank details by SMS. Your order ships once the transfer is confirmed.</div>`,
    };
    const showExtra = (id) => {
      $("#payExtra").innerHTML = extras[id];
      $$(".pay__opt").forEach((o) => o.classList.toggle("is-active", o.querySelector("input").value === id));
    };
    $("#payOptions").addEventListener("change", (e) => showExtra(e.target.value));
    showExtra("cod");

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const bad = $$("[required]", form).find((i) => !i.value.trim());
      if (bad) { bad.focus(); shake(bad.closest(".field")); return toast("Please complete all fields."); }
      const btn = $("#placeOrder");
      btn.classList.add("is-loading");
      btn.disabled = true;
      await wait(1600);
      const fd = new FormData(form);
      const pay = D.payments.find((m) => m.id === fd.get("pay"));
      const order = {
        id: "AU-" + Math.floor(100000 + Math.random() * 900000),
        items: store.cart,
        total: subtotal() + deliveryFor(subtotal()),
        pay: pay.label,
        city: fd.get("city"),
        name: String(fd.get("fullname")).trim().split(" ")[0],
      };
      try { sessionStorage.setItem("aurelle_pk2_order", JSON.stringify(order)); } catch {}
      store.cart = [];
      location.hash = "#/success";
    });
  };

  /* ---------------- SUCCESS ---------------- */
  function renderSuccess() {
    let order;
    try { order = JSON.parse(sessionStorage.getItem("aurelle_pk2_order")); } catch {}
    if (!order) return renderHome();
    return `
    <section class="success">
      <canvas id="confetti"></canvas>
      <div class="success__badge"><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="24"/><path d="M15 27l7 7 15-16"/></svg></div>
      <p class="eyebrow">Order ${order.id}</p>
      <h1>Shukriya, ${esc(order.name)}. It's on its way.</h1>
      <p>We're polishing the piece and printing your card now. Delivery to ${esc(order.city)} in 2–4 working days · ${esc(order.pay)} · ${money(order.total)}</p>
      <div class="success__card">${greetingCard(order.items[0], { flipped: true })}</div>
      <a class="btn btn--dark" href="#/">Back to home</a>
    </section>`;
  }
  afterRender.success = () => {
    const c = $("#confetti");
    if (c) confetti(c);
    setTimeout(() => $(".success .gcard")?.classList.remove("is-flipped"), 1400);
    setTimeout(() => $(".success .gcard")?.classList.add("is-flipped"), 3000);
  };

  /* ---------------- Bag drawer ---------------- */
  const subtotal = () => store.cart.reduce((s, it) => s + (productById(it.productId)?.price || 0) * it.qty, 0);

  function lineItem(it, editable = true) {
    const p = productById(it.productId);
    const c = cardById(it.cardId);
    if (!p) return "";
    return `
      <div class="bagline" data-uid="${it.uid}">
        <div class="bagline__media">
          <div class="bagline__img ${p.contain ? "is-contain" : ""}"><img src="${img(p.img, 200)}" alt="" /></div>
          <div class="bagline__card"><img src="${it.photo || img(c?.img || "", 200)}" alt="" /></div>
        </div>
        <div class="bagline__info">
          <strong>${esc(p.name)}</strong>
          <small>${esc(it.metal || "")}</small>
          <small class="bagline__note">✉ ${esc(c?.name || "")}${it.to ? " · for " + esc(it.to) : ""}</small>
          <em class="bagline__msg">“${esc(it.message.slice(0, 60))}${it.message.length > 60 ? "…" : ""}”</em>
          ${editable ? `
          <div class="qty">
            <button data-act="dec" aria-label="Decrease">−</button><span>${it.qty}</span><button data-act="inc" aria-label="Increase">+</button>
            <button class="bagline__remove" data-act="rm">Remove</button>
          </div>` : `<small>Qty ${it.qty}</small>`}
        </div>
        <span class="price">${money(p.price * it.qty)}</span>
      </div>`;
  }

  function renderDrawer() {
    const cart = store.cart;
    const sub = subtotal();
    $("#drawerBody").innerHTML = cart.length
      ? cart.map((it) => lineItem(it)).join("")
      : `<div class="drawer__empty"><div class="logo__mark logo__mark--xl"></div><p>Your bag is waiting for something beautiful.</p><a class="btn btn--dark" href="#/shop">Shop jewelry</a></div>`;
    $("#drawerFoot").innerHTML = cart.length
      ? `<div class="summary__rows">
           <div><span>Delivery</span><span class="free">${deliveryFor(sub) ? money(deliveryFor(sub)) : "Free"}</span></div>
           <div class="summary__total"><span>Subtotal</span><span>${money(sub)}</span></div>
         </div>
         <a class="btn btn--dark btn--block" href="#/checkout">Checkout</a>
         <a class="btn btn--ghost btn--block" href="#/create">Create another gift</a>`
      : "";
  }
  $("#drawerBody").addEventListener("click", (e) => {
    const b = e.target.closest("[data-act]");
    if (!b) return;
    const uid = b.closest(".bagline").dataset.uid;
    let cart = store.cart;
    const it = cart.find((x) => x.uid === uid);
    if (b.dataset.act === "inc") it.qty++;
    if (b.dataset.act === "dec") it.qty = Math.max(1, it.qty - 1);
    if (b.dataset.act === "rm") cart = cart.filter((x) => x.uid !== uid);
    store.cart = cart;
    renderDrawer();
  });

  function openDrawer() { renderDrawer(); document.body.classList.add("drawer-open"); }
  function closeMenus() { document.body.classList.remove("drawer-open", "menu-open", "sheet-open"); }
  $$("#cartBtn, #tabBag").forEach((b) => b.addEventListener("click", (e) => { e.preventDefault(); openDrawer(); }));
  $("#closeDrawer").addEventListener("click", closeMenus);
  $("#scrim").addEventListener("click", closeMenus);
  $("#burger").addEventListener("click", () => document.body.classList.toggle("menu-open"));
  document.addEventListener("keydown", (e) => e.key === "Escape" && closeMenus());

  function updateCartCount() {
    const n = store.cart.reduce((s, it) => s + it.qty, 0);
    $$(".cart-count").forEach((el) => {
      el.textContent = n;
      el.classList.toggle("is-visible", n > 0);
      el.classList.remove("bump");
      void el.offsetWidth;
      el.classList.add("bump");
    });
  }

  /* ---------------- Effects ---------------- */
  let io;
  function initReveal() {
    io?.disconnect();
    io = new IntersectionObserver(
      (entries) => entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } }),
      { threshold: 0.1, rootMargin: "0px 0px -30px 0px" }
    );
    $$(".reveal, .hero__title, .hero__visual").forEach((el) => io.observe(el));
  }

  function initTilt() {
    if (!canHover) return;
    $$(".tilt").forEach((el) => {
      el.addEventListener("mousemove", (e) => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        el.style.transform = `perspective(900px) rotateX(${-y * 8}deg) rotateY(${x * 10}deg) translateY(-6px)`;
        el.style.setProperty("--sx", (x + 0.5) * 100 + "%");
      });
      el.addEventListener("mouseleave", () => (el.style.transform = ""));
    });
  }

  // Header state + parallax (lighter on phones)
  let ticking = false;
  window.addEventListener("scroll", () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      $("#header").classList.toggle("is-scrolled", scrollY > 20);
      $$(".parallax").forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) return;
        const off = (r.top + r.height / 2 - innerHeight / 2) * parseFloat(el.dataset.speed || 0.1);
        el.firstElementChild.style.transform = `translateY(${off}px) scale(1.15)`;
      });
      const hero = $(".hero__img img");
      if (hero && scrollY < innerHeight) hero.style.transform = `translateY(${scrollY * (canHover ? 0.12 : 0.06)}px) scale(1.08)`;
      ticking = false;
    });
  }, { passive: true });

  function flyToCart(src) {
    const target = innerWidth <= 900 ? $("#tabBag") : $("#cartBtn");
    if (!src || !target) return;
    const r = src.getBoundingClientRect();
    const t = target.getBoundingClientRect();
    const ghost = src.cloneNode(true);
    ghost.classList.add("fly");
    Object.assign(ghost.style, { left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px" });
    document.body.appendChild(ghost);
    requestAnimationFrame(() => {
      ghost.style.transform = `translate(${t.left + t.width / 2 - r.left - r.width / 2}px, ${t.top + t.height / 2 - r.top - r.height / 2}px) scale(${Math.min(0.2, 40 / r.width)}) rotate(-12deg)`;
      ghost.style.opacity = ".4";
    });
    setTimeout(() => ghost.remove(), 800);
  }

  function shake(el) {
    if (!el) return;
    el.classList.remove("shake");
    void el.offsetWidth;
    el.classList.add("shake");
  }

  let toastTimer;
  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    t.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("is-visible"), 2600);
  }

  function downscale(file, max) {
    return new Promise((res, rej) => {
      const fr = new FileReader();
      fr.onerror = rej;
      fr.onload = () => {
        const im = new Image();
        im.onload = () => {
          const k = Math.min(1, max / Math.max(im.width, im.height));
          const cv = document.createElement("canvas");
          cv.width = Math.round(im.width * k);
          cv.height = Math.round(im.height * k);
          cv.getContext("2d").drawImage(im, 0, 0, cv.width, cv.height);
          res(cv.toDataURL("image/jpeg", 0.82));
        };
        im.onerror = rej;
        im.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
  }

  function confetti(canvas) {
    const ctx = canvas.getContext("2d");
    const dpr = devicePixelRatio || 1;
    canvas.width = canvas.offsetWidth * dpr;
    canvas.height = canvas.offsetHeight * dpr;
    const small = innerWidth < 600;
    const colors = ["#b8945a", "#e7d3a8", "#1c1a17", "#9b1c2c", "#f4ead8"];
    const parts = Array.from({ length: small ? 90 : 160 }, () => ({
      x: canvas.width / 2 + (Math.random() - 0.5) * 200,
      y: canvas.height * 0.3,
      vx: (Math.random() - 0.5) * 18 * dpr * (small ? 0.6 : 1),
      vy: -Math.random() * 16 - 4,
      s: (Math.random() * 8 + 4) * dpr * 0.7,
      r: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.3,
      c: colors[(Math.random() * colors.length) | 0],
    }));
    let frame = 0;
    (function tick() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      parts.forEach((p) => {
        p.vy += 0.35; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r);
        ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
        ctx.restore();
      });
      if (++frame < 240 && document.body.contains(canvas)) requestAnimationFrame(tick);
    })();
  }

  /* ---------------- Boot ---------------- */
  window.addEventListener("hashchange", router);
  window.addEventListener("load", () => setTimeout(() => $("#preloader").classList.add("is-done"), 400));
  setTimeout(() => $("#preloader").classList.add("is-done"), 2500); // fallback
  updateCartCount();
  router();
})();
