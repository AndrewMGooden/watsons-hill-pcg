# Watson's Hill Pentecostal Church of God

Website for Watson's Hill Pentecostal Church of God, Downs District, Manchester, Jamaica.
Senior Pastor: Rev. Kayan Powell.

**Live site:** https://watsons-hill-pcg.netlify.app

A static site (HTML, CSS and JavaScript, no build step):

- `index.html`: the whole page
- `css/style.css`: styles
- `js/main.js`: live "next gathering" countdown (Jamaica time), click-to-play YouTube, gallery lightbox, prayer-request form (opens an email to the church), share button
- `assets/img`: photos
- `assets/video`: the promo video

## Updating

- **Service times:** edit the `EVENTS` list in `js/main.js` and the matching cards in `index.html`.
- **Latest sermon:** change `data-id` on the `.yt-embed` block in `index.html` to the new YouTube video ID, and swap the thumbnail.

## Hosting

Deployed on Netlify straight from this repository. Every push to `main` redeploys automatically.
