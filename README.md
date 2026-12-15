# Zahra Flowers

Hand-tied bouquets for every occasion, delivered across Amman the same day.

**Live demo:** [English](https://naderdweik.github.io/zahra-florist/) · [العربية](https://naderdweik.github.io/zahra-florist/ar/)

> **Concept project.** Zahra Flowers is a fictional business, not a real client. This site was designed and built as a portfolio piece by Nibnee.

![Zahra Flowers, English version](screenshots/en.webp)

<details>
<summary>Arabic version</summary>

![Zahra Flowers, Arabic version](screenshots/ar.webp)

</details>

## The brief (fictional)

Orders came in as photos and voice notes on WhatsApp. Customers could not see prices before asking, delivery times were guessed, and gift messages were dictated over the phone and often misspelled.

## The solution

A bilingual shop with a live bouquet builder that draws the arrangement as you choose stems, a delivery picker that respects the 2 pm same-day cutoff and each area’s fee, and a gift card with a live preview, all ending in a saved cart and order confirmation.

## Features

- Bouquet builder with a live layered preview
- Occasion shop with filters and sorting
- Same-day delivery with a 2 pm cutoff and area fees
- Gift card with 160-character limit and live preview
- Cart, checkout and order confirmation, saved on the device

## Pages

Home · Occasion shop · Bouquet builder · Cart · Checkout · Order

## Built with

- [Astro](https://astro.build) and TypeScript
- English (`/`) and right-to-left Arabic (`/ar`)

## Run it locally

Needs Node 22.12 or newer.

```sh
npm install
npm run dev      # http://localhost:4321
npm run build    # static build in dist/
```

## Code layout

- `src/site/`: the website itself: page sections, content in both languages, and artwork
- `src/layouts/Shell.astro`: HTML shell, photo credits and language switch
- `src/pages/`: the English and Arabic routes

Photos are from [Unsplash](https://unsplash.com), loaded from its CDN, with photographers credited in the site footer.
