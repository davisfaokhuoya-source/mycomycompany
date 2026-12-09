# Fix: Phase JS showing as visible text on thevictorias.com.ng

## What went wrong

Screenshots show Phase 0 bootstrap (RBAC matrix, `vicCan`, `vicLoadFlags`, etc.) **rendered as page text** on:

- `https://thevictorias.com.ng/`
- `https://thevictorias.com.ng/interest.html`
- `https://thevictorias.com.ng/bridge.html`

That only happens when the browser treats the code as **HTML text**, not as JavaScript. Typical causes after moving surfaces to another repo:

1. The big inline Phase 0–5 blocks were pasted into the page **without** wrapping `<script>…</script>`  
2. A CMS / static host / sanitizer **stripped** `<script>` tags but left the code  
3. An early `</script>` inside a string closed the tag; the rest of the file printed as text  
4. Content was pasted into a rich-text / markdown field that does not allow scripts  

The programme pack’s own `surfaces/*.html` files **do** use proper `<script>` tags. The live site merge is what broke.

---

## Fix now (production)

### Step 1 — Remove the broken injection

On **every** live page that shows the gibberish:

1. Open the HTML source in your **new repo** (not only the browser).  
2. Search for any of:

   - `PHASE 0: Contract`
   - `VIC_SCHEMA_VERSION`
   - `FALLBACK_MATRIX`
   - `vicNormalizeSessionFromLegacy`
   - `phase0.bootstrap`

3. Delete the **entire** broken block from the HTML comment through the end of that injection (all Phase 0–5 inline blobs if present).  
4. Deploy. The site should look normal again (nav, content, no code wall).

### Step 2 — Load helpers the safe way (external files)

Copy from the programme pack into your other repo, e.g.:

```text
your-repo/
  public/   (or assets/)
    vic/
      vic-phase0-bootstrap.js
      vic-phase1-work.js
      vic-phase2-billing.js
      vic-phase3-artifacts.js
      vic-phase4-ops.js
      vic-phase5-academy.js
      vic-rbac-matrix.json   (optional; bootstrap has fallback matrix)
```

Source of truth:

`programme/shared/js/*.js`  
(from `victorias-programme-pack-v1.zip`)

### Step 3 — One small snippet before `</body>`

Do **not** paste the full bootstrap source into HTML. Only add tags like this:

```html
<!-- Victorias programme helpers — external only -->
<script src="/vic/vic-phase0-bootstrap.js"></script>
<script>
  window.__VIC_SURFACE = "public";  /* public | interest | admin | career | client | academy */
</script>
<script src="/vic/vic-phase1-work.js"></script>
<script src="/vic/vic-phase2-billing.js"></script>
<script src="/vic/vic-phase3-artifacts.js"></script>
<script src="/vic/vic-phase4-ops.js"></script>
<script src="/vic/vic-phase5-academy.js"></script>
```

Adjust paths to match your repo (`/assets/vic/…`, CDN, etc.).

Surface values:

| Page | `__VIC_SURFACE` |
|------|-----------------|
| Home / marketing | `public` |
| Interest form | `interest` |
| Admin / bridge | `admin` |
| Career hub | `career` |
| Client dashboard | `client` |
| Academy | `academy` |

### Step 4 — Optional flags (programme defaults)

Only if you want local/demo flags on before the gateway exists:

```html
<script>
  window.__VIC_FLAGS = Object.assign({
    "phase0.bootstrap": true,
    "phase0.rbac_ui": true
  }, window.__VIC_FLAGS || {});
</script>
```

Put this **before** the phase0 script, or rely on defaults inside the JS files.

---

## Per-surface checklist

| Live URL | Action |
|----------|--------|
| `/` (public) | Strip broken inline JS → add external tags, surface `public` |
| `/interest.html` | Same, surface `interest` |
| `/bridge.html` (admin) | Same, surface `admin` |
| Partner / client / academy pages | Same pattern |

---

## Verify

1. View page — **no** raw `function getMatrix` / `FALLBACK_MATRIX` text.  
2. DevTools → Console: no flood of syntax errors from text nodes.  
3. Console: `window.VIC_SCHEMA_VERSION` → `"1.0.0"`  
4. Console: `typeof window.vicCan` → `"function"`  
5. Network tab: `/vic/vic-phase0-bootstrap.js` returns **200** and `Content-Type: …javascript`

---

## If scripts are still stripped

Your host may block inline or even external scripts on some routes:

- Host JS under the same origin static folder  
- Ensure MIME type is `application/javascript` or `text/javascript`  
- Do not put programme JS inside WordPress “Custom HTML” blocks that sanitize scripts  
- Prefer static HTML / your app shell for admin and portals  

---

## Do not

- Paste the contents of `vic-phase0-bootstrap.js` into the middle of a page body  
- Commit the giant inline Phase blocks from an old programme surface merge into the new repo without checking `<script>` balance  
- Leave broken injection “for later” — it breaks UX and SEO on the homepage  

---

## After the site is clean

Backend still implements Phase checklists. Front-end only needs the external helpers + correct `__VIC_SURFACE`. Full contracts remain in `programme/phase-*/`.
