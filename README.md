# Seif Soliman's Portfolio

My personal portfolio, live at [seifsoliman.me](https://seifsoliman.me). I'm a full-stack developer, and this is where my work and my story live.

![Portfolio preview](public/img/og.png)

## What's in it

- **Home** (`/`): a scroll-driven career road, my projects (filter them by tool), experience, certificates, tech stack and contact.
- **My story** (`/about`): the same career told as a story, with my experience, education, languages and what I like outside work.
- **Project pages** (`/project?id=…`): one page per project, built from the project data.
- Light and dark themes, and a layout that works down to small phones.

## How it's built

No framework. It's plain HTML, CSS and JavaScript (ES modules), bundled with [Vite](https://vite.dev).

- **Smooth scroll:** [Lenis](https://lenis.darkroom.engineering)
- **Font:** Archivo, from Google Fonts
- **Contact form:** Netlify Forms
- **Content:** JSON files in `public/data/`, edited through [Decap CMS](https://decapcms.org) at `/admin`, with images on Cloudinary
- **Hosting:** Netlify, which deploys every push to `main`

## Project structure

```
html/            the three pages (index, about, project)
js/              page scripts (home, cv, project) and shared modules
styles/          stylesheets
public/data/     the content: site, experience, projects, certificates, tech stack
public/admin/    Decap CMS config
public/img/      images
tools/           build helpers (sitemap)
tests/           tests
```

## Run it locally

```sh
git clone https://github.com/byseif21/portfolio-website.git
cd portfolio-website
npm install
npm run dev
```

Other scripts:

- `npm run build` builds the site into `dist/`
- `npm run preview` serves the build locally
- `npm test` runs the tests
- `npm run lint` and `npm run format:check` check the code
- `npm run cms` starts the local CMS server, then open `/admin`

Some optional features read values from a `.env` file. See `.env.example` for the names.

## License and credit

You're welcome to explore, modify, or build upon this project for personal use. If you use or adapt a significant part of the code, **a credit would be appreciated**. For example, mention **Seif Soliman (byseif21)** in your project's README or footer.

## Contact

- Portfolio: [seifsoliman.me](https://seifsoliman.me)
- LinkedIn: [Seif Soliman](https://www.linkedin.com/in/-seif-soliman/)
- GitHub: [@byseif21](https://github.com/byseif21)
