# plinthia

Website of plinthia, Julio C. Moreno's studio: shop drawings for US cabinet shops, millwork companies and drafting firms.

The studio name is styled in lowercase: **plinthia**.

## Edit and build

Netlify serves `public/` as it is (`netlify.toml`), with no build step. Page text lives in `src/`; the menu, footer and page frame live in `build.py`. After a change:

```
python3 build.py                              # rewrites the pages in public/
python3 -m http.server --directory public     # then open http://localhost:8000
```

Commit the generated pages too.

- `public/site.css`: every page. `public/home.css`: the scroll experience on the home page
- `public/js/model.js`: the TV and bar unit, modelled from its drawing in inches. `app.js`: camera, chapters and text. `space.js`: the floating sheets
- `public/js/projects.js`: the portfolio list. Files go in `public/sheets/`: `<id>-<n>.webp` for each full sheet, `<id>-h.webp` for the main view, `<id>-h-t.webp` for its thumbnail
- `public/js/vendor/`: Three.js 0.187.0 (MIT)
- The contact form uses Netlify Forms, form name `quote`
- `later/architecture/`: Julio's own work, kept for a later section. Not public

Client names, addresses and title blocks were removed from the sheets. Do the same with every new one.

## License

The site code and original SVG marks are released under the MIT License. See `LICENSE`. The drawings in `public/sheets/` and `public/img/`, the images in `later/` and the raster brand assets remain copyright Julio C. Moreno and are not covered by it.

## Quote emails

`netlify/functions/quote-email.mjs` emails each verified quote request to julio@plinthiastudio.com through Zoho, with the client as the reply address. It needs `ZOHO_PASSWORD` (a Zoho application-specific password) in the Netlify environment variables. Without it nothing is sent and the requests stay in Netlify Forms.
