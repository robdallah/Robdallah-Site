# Rob Abdallah, photographer

One landing page, a portfolio of whole shoots, and eight pages that are each a few photographs
and a letter to write.
Plain HTML, CSS and JavaScript: no build step, nothing to install.

## See it

```
python3 -m http.server
```

Then open http://localhost:8000. (Opened straight from disk, browsers block the moving
city and lake, and the still photographs show instead.)

## What is where

- `index.html`: the landing page. Scrolling takes the skyline from dusk to night, lights the
  lanterns, then brings morning to the lake. The rows below lead to the other pages.
- `engagements`, `portraits`, `street`, `hotels`, `food`, `music`, `buildings`
  and `hello` (`.html`): photographs on one side, the letter on the other. Visitors tuck the
  photographs they like into the letter.
- `portfolio.html`: one full-window cover per shoot, dissolving from one to the next (`covers.js`).
- `hannah-nick`, `allie-gabby`, `graduation` and `street-photographs` (`.html`): a whole shoot each, walked
  sideways on a wide window and scrolled down on a phone (`walk.js`). `shoot.css` styles these pages.
- `city.js`: the skyline. `img/lights.webp` and `img/lights-tall.webp` hold the windows where the
  photograph has them, building by building, and when each one comes on.
- `lake.js`: the ripples and the reflected words.
- `story.js`: what happens at which point of the scroll.
- `write.js`: the letter. `lightbox.js`: the full-screen viewer.

## Where it lives

https://robdallah.com, served by GitHub Pages from the `main` branch. `CNAME` holds the domain;
keep that file. A push to `main` updates the site within a minute or two.

## Where letters go

The top of `write.js` has three settings:

- `email`: shown on every page.
- `instagram`: the account the "message me on Instagram" link opens a chat with.
- `key`: a Web3Forms access key (web3forms.com). With it, letters send straight from the page to the
  inbox the key was made for. The key is meant to be public. Left empty, the button opens the
  visitor's email app with the letter written instead.

## Changing photographs

Each photograph is stored twice in `img/`: `name.webp` (2048 px) and `name-s.webp` (1000 px).
To swap one, replace both files and update its `alt` and `data-cap` text in the page.

Fonts: Six Caps and Instrument Sans, both under the SIL Open Font License.
