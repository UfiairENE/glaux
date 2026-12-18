# GlauxSec website

Static marketing site for glauxsec.com. Plain HTML and CSS, about 1 KB of JavaScript for the menu and the form, no server code. No framework, no trackers.

## Structure

```
site.config.json     Email, social links, site URL
build.mjs            Tiny build script (no dependencies). src/ -> dist/
src/pages/           index, services, about, contact, privacy, 404
src/partials/        layout, header, footer
src/css, src/js      Styles and scripts (hashed file names on build)
src/static/          Copied to dist/ as is: _headers, robots.txt, .well-known/, favicons, images, font
logo/                Logo SVGs and the favicon set
wrangler.toml        Cloudflare Pages config
```

## Run locally

You need Node 20 or newer.

```bash
npm install
npm run dev      # builds, then serves http://localhost:8788
```

`npm run dev` uses Wrangler, so the real `_headers` file is applied locally. Edit files in `src/`, then stop and run `npm run dev` again (it does not watch).

## Build

```bash
npm run build     # writes the site to dist/
npm run todos     # lists every TODO marker and placeholder
```

## Deploy to Cloudflare Pages

### One time setup

1. Create the Pages project. Either:
   - **Git:** push this folder to GitHub, then Cloudflare dashboard > Workers & Pages > Create > Pages > Connect to Git. Build command `npm run build`. Output directory `dist`. Or
   - **Direct upload:** run `npx wrangler login`, then `npm run deploy`.
2. Custom domains tab: add `glauxsec.com` and `www.glauxsec.com`. Redirect `www` to the bare domain.

No accounts, API keys or variables are needed. Cloudflare Pages has a free plan that covers a site like this.

### HTTPS only

In the Cloudflare dashboard for glauxsec.com: SSL/TLS > Edge Certificates, turn on **Always Use HTTPS** and **Automatic HTTPS Rewrites**. Set the minimum TLS version to 1.2. The site also sends a Strict-Transport-Security header and a `upgrade-insecure-requests` CSP directive.

### After the first deploy

- Try the contact form. Check that both buttons open a filled-in email addressed to contact@glauxsec.com.
- Open the site with the browser console open and confirm there are no CSP errors.
- Check the headers at https://securityheaders.com and run Lighthouse.
- Consider adding glauxsec.com to the HSTS preload list (https://hstspreload.org) once you are sure every subdomain supports HTTPS. The header already allows it.
- Put a reminder in your calendar to renew the `Expires` date in `src/static/.well-known/security.txt` before 1 December 2027.

## Security headers

All set in `src/static/_headers` (Cloudflare Pages reads this file):

- Content-Security-Policy: same origin only. No third-party scripts, frames or connections. No inline scripts or styles.
- Strict-Transport-Security, X-Content-Type-Options, Referrer-Policy, Permissions-Policy.
- Also: X-Frame-Options, Cross-Origin-Opener-Policy.

If you add anything new (analytics, fonts, embeds), you must add its origin to the CSP. Do not add `unsafe-inline`.

## Contact form

There is no server. The form checks the fields in the browser (name, valid email, message of at least 10 characters, length limits, no line breaks in single-line fields). Then it opens a ready-to-send email addressed to contact@glauxsec.com:

- **Open in my email app** uses a `mailto:` link.
- **Open in Gmail** opens a Gmail compose window in a new tab.

Nothing is sent, stored or logged by the site. The visitor presses send themselves. Because nothing is posted to a server, there is nothing for bots to spam, so there is no CAPTCHA.

Trade-offs: visitors with no email app set up and no Gmail will not get far, and some visitors will open the email and not send it. The address is always shown on the page as a fallback. The recipient address is set in `src/js/form.js` and in `site.config.json`. Change both if it changes. The message is limited to 1200 characters so the link stays short enough for email apps.

If you later want submissions delivered without the visitor's email app, you can add a form service (Resend and Cloudflare Email Routing both have free options). That would need server code and a spam check again.

## Analytics

None. If you add some later, use a privacy-friendly option such as Cloudflare Web Analytics (no cookies) or Plausible, update the CSP, and update `src/pages/privacy.html`.

## Editing content

- Text lives in `src/pages/*.html`. Each page starts with a small front matter block (title, description, path).
- Email, LinkedIn, GitHub and the year are set once in `site.config.json` and the footer.
- Colours and fonts are CSS variables at the top of `src/css/style.css`.
- Colour check: all text pairs meet WCAG AA. On dark sections small crimson labels use `#FF4D5A`, because `#C1121F` on `#0B0B0F` is only 3.2:1. Crimson `#C1121F` is used for buttons, large shapes and on light sections.

## Logo and favicons

The mark is the owl image (`src/static/img/owl-mark.webp` in the header and footer), next to the "GlauxSec" wordmark.

In `logo/`:

- `owl-mark-light.png` (cream, for dark backgrounds) and `owl-mark-dark.png` (near-black, for light backgrounds): the owl with a transparent background.
- `glauxsec-wordmark-white.svg`, `glauxsec-wordmark-black.svg`: the wordmark. The text is converted to outlines, so it does not need the font.
- `favicons/`: favicon.ico, 16 and 32 px PNGs, Apple touch icon, 192 and 512 px icons. They use a close crop of the owl's face on a near-black rounded square.

There is no SVG mark. The owl is a raster image, so it is not a true one-colour logo.

## Fonts and images

- Manrope (SIL Open Font License), self-hosted in `src/static/fonts/`. No Google Fonts requests.
- The hero and About owl image is `src/static/img/owl.webp`. See TODO.md about its licence.

