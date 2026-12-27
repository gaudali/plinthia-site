# plinthia

Website of plinthia, Julio C. Moreno's studio: shop drawings for US cabinet shops, millwork companies and drafting firms, plus a separate section for his own architecture and furniture.

The studio name is styled in lowercase: **plinthia**.

## Edit and build

Page text lives in `src/`, one file per page. The header, footer, menus and the list of work samples live in `build.py`. After a change:

```
python3 build.py                 # rewrites the pages
python3 -m http.server           # then open http://localhost:8000
```

Commit the generated folders too. Netlify serves them as they are, with no build step.

- `site.css`, `site.js`: styles and scripts for every page
- `brand/`: logos. `img/`: drawings (WebP), with smaller `-t` thumbnails
- Forms use Netlify Forms: `quote` and `architecture`
- Slots with class `pend` are waiting for Julio's own images. Fill or remove them before launch.

Client names, addresses and title blocks were removed from the published sheets.

## License

The site code and original SVG marks are released under the MIT License. See `LICENSE`. The images in `img/` and the raster brand assets remain copyright Julio C. Moreno and are not covered by it.
