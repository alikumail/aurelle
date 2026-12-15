# Aurelle: Jewelry + Personalised Card (POC)

A static HTML/CSS/JS prototype of a gifting store for **artificial / fashion jewelry** in **Pakistan**: stainless steel and alloy in gold, silver and rose-gold tones, with zircon, crystal, faux pearl and artificial kundan. There is no real gold or silver. Prices are in **PKR** and the site is in English.
Occasions include Eid, Shaadi, Birthday, Anniversary, New Baby, Congratulations and Thank You. Checkout offers Cash on Delivery, card, JazzCash, Easypaisa and bank transfer, with +92 phone numbers and Pakistani cities.

It is **mobile-first**:
- A bottom tab bar on phones.
- Sticky "Personalise" and "Add to bag" bars.
- A full-screen card preview.
- Swipeable pickers and filters.
- A collapsible order summary at checkout.
- Safe-area support for notched phones.
- 16px inputs, so iOS doesn't zoom in when you type.

The customer can:

1. **Start with a piece** (Jewelry → product page → Personalise) **or start with a card** (Cards → choose a template).
2. In the **Gift Studio**, pick or confirm the jewelry and colour tone, pick a card design, **upload one photo**, and write a **special message** (To / From, plus handwriting style). A live 3D card preview flips between the front and the inside.
3. **Add to bag**. The cart is a slide-out drawer with quantities, kept in `localStorage`.
4. **Checkout** is a mock form. It leads to an order confirmation with confetti and the finished card.

All data is hard-coded in [`js/data.js`](js/data.js). There is no backend and no real payment.

## Run locally

```bash
python3 -m http.server 8080
# open http://localhost:8080
```

## Deploy to GitHub Pages

```bash
git init && git add . && git commit -m "Aurelle POC"
git branch -M main
git remote add origin https://github.com/<you>/aurelle.git
git push -u origin main
```

Then on GitHub, go to **Settings → Pages → Source: Deploy from a branch → `main` / root**.
The demo goes live at `https://<you>.github.io/aurelle/`. All paths are relative, so it works from a sub-folder.

## Structure

```
index.html        App shell (header, cart drawer, footer)
css/styles.css    All styling and animations
js/data.js        Mock products, card templates, fonts, media
js/app.js         Hash router, pages, Gift Studio, cart, checkout
assets/           Local product image(s)
```

Photography: [Unsplash](https://unsplash.com) (Unsplash License).
# aurelle
