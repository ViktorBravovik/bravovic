# Bravovic

Viktor's link-in-bio landing page. One goal: get a visitor to text their problem in an Instagram DM.

Static HTML/CSS/JS with a Vercel function in `api/plan.js`.

## The page

Four screens over a fixed starfield canvas that streams outward as the page scrolls:

1. **Hero** — portrait and logo, headline, call to action.
2. **Work** — three client projects, each linking to the live site.
3. **Plans** — free practical plans by email. The form on `/plans` posts to `/api/plan`.
4. **Finale** — the ask, with the Instagram DM button.

The page never takes over scrolling: no pinned sections, no held gestures.

## Local development

Open `index.html` directly in a browser, or serve the folder with any static server:

```bash
npx serve .
```

## Deployment

Deployed to Vercel from this repository's `main` branch: https://bravovic.vercel.app

The share image (`assets/share.jpg`) is referenced by its full URL in the `og:image` tag. If the site moves to another domain, update that tag and `og:url`.

## Plan delivery

Set the server-side Vercel variable `PLANS_ENDPOINT` to the HTTPS fulfillment service, then redeploy. Without it, the function validates the form and returns the bundled blank placeholder PDF URL. No email is stored or sent in this mode. The service receives multipart fields `email` and `plan=camera`. It should handle retries idempotently and return JSON with `delivered: true` only after sending the plan, or an HTTPS `downloadUrl` for a PDF accessible by a browser GET with CORS. The latter starts the flight when the browser has received the PDF and a download has been requested. Browser settings control whether it is saved.

Use `/plans` for the real form. The demo at `/plans?preview=flight` bypasses submission. A static server alone cannot run the API.
