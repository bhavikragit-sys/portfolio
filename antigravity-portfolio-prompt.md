# Build my developer portfolio in Next.js

## Role and source of truth
You are a senior creative front-end engineer. Convert `reference/portfolio.html` into a production Next.js site. Read the whole file first, including its CSS and scripts. It is my finalized design: keep its theme, layout, copy, links and interactions. Where CSS rules are repeated, the last one wins. Improve motion and performance, but do not redesign.

## Stack
- Next.js (latest stable, App Router), TypeScript strict, statically generated
- SCSS Modules plus global tokens and mixins. No Tailwind or UI kit
- GSAP with ScrollTrigger and `@gsap/react`
- Motion (the `motion` package, formerly Framer Motion)
- Anime.js v4 for text animation
- Three.js with custom GLSL shaders
- Lenis for smooth scrolling (do not add Locomotive as well)
- `detect-gpu` to choose WebGL quality, `@next/bundle-analyzer` and Lighthouse CI to guard performance

Check the current official docs for each library before using its API.

## Theme (keep exactly)
- Colours: background `#080808`, ink `#ece9e1`, dim `#8d8a84`, red `#ff2b24`, green `#35f26a`, rule `#ffffff1a`, board green `#149a60`, LinkedIn blue `#46b4f2`, paper `#e8d9b5` and `#f4f1e8`
- Background: 22px grid of `#ffffff0d` lines
- Fonts through `next/font/google`: Instrument Sans (400, 500, 600) for body, Instrument Serif (400) for display, Space Mono (400, 700) for labels and code
- Layout: fixed 270px left column, sticky top bar, content max width 1040px, single column below 860px

## No logo
Remove the "B_ NGP" monogram. No logo, initials mark or name branding anywhere, including the loader, header and favicon (use a plain red square). The header path reads `~ / section`, and the resume stamp ring drops my name. My name stays only as ordinary text in the intro, resume, footer and metadata.

## Content and interactions to preserve
1. **Portrait:** extract the embedded base64 image. It is drawn as dots that drift, scatter from the pointer, turn into characters `01XYZ` in red, with a passing red scan line.
2. **Status pill:** each tap cycles through what I'm working on.
3. **Say hello** mail link.
4. **Top bar:** section dropdown that tracks the active section, Nagpur time-of-day message, live IST clock.
5. **Hero:** intro text and a 2,400-point 3D shape that morphs between sphere, torus and helix. Drag to rotate, click or Enter to change. Rotating resume stamp opens the resume dialog.
6. **Projects:** STAYORA interface mockups (listings, property page, booking calendar) with pointer tilt, then CRAVEIT, TARK and EVOLV as planned.
7. **About:** text, skills list, LeetCode link.
8. **Photos:** draggable, rotated photo and sketch pile.
9. **Contact:** green collage board with draggable GitHub, LinkedIn, LeetCode code card, email card with copy button, resume stamp, email button and "Tidy the desk". A drag must never trigger a click.

## Contact form and database
- Add a small form (name, email, message) to the contact section, below the collage board, matching the theme. Keep the board and email links as they are
- MongoDB Atlas with Mongoose, saving through a Next.js Server Action
- Store only name, email, message and created date
- Validate with Zod on the server, limit field lengths, rate limit (with a store that works across serverless instances) and add a honeypot field against spam
- Keep the connection string in `.env.local`, never expose it to the client, and reuse the connection. Provide `.env.example`
- Show sending, success and error states, and keep the typed text if sending fails
- Add a short line saying the details are used only to reply
- Do not build an admin page or public message list. I will read messages in the Atlas dashboard
- The rest of the site stays statically generated, and portfolio content stays in local typed data files

## Animation plan (one owner per job)
Never let two libraries animate the same property of the same element.

**GSAP: page timelines and scroll**
- Intro timeline after the loader: sidebar, top bar, hero heading, paragraphs, 3D shape, stamp
- One reveal timeline per section, built with ScrollTrigger
- Projects: mockup windows and phones slide in at slightly different parallax speeds
- About: skills lines appear one by one
- Photos: pictures drop onto the desk and settle at their rotation
- Contact: board pieces scatter in; "Tidy the desk" eases every piece home

**Motion: React UI state**
- Dropdown, resume dialog, status pill text swap, button hover and tap, draggable pieces (spring feel)

**Anime.js: text only**
- Headings reveal by character or word; a short scramble effect on small mono labels and link hovers
- Split text must keep the full sentence readable to screen readers and crawlers

**Three.js and GLSL**
- Do the hero morph in the vertex shader with position attributes and a `uProgress` uniform, not a JavaScript loop
- Add subtle noise drift, pointer repulsion and soft round points
- Build the portrait as a shader point cloud if it looks identical to the original; otherwise keep 2D canvas

**Micro-interactions**
- Link underline draw, button press, stamp spin, "Copied" confirmation, card lift, grab and release scale, active section highlight, visible green focus ring

## Animation architecture
- One master loop: `gsap.ticker` drives Lenis, Three.js and canvas rendering. No separate `requestAnimationFrame` loops
- Connect Lenis to `ScrollTrigger.update`, and set `gsap.ticker.lagSmoothing(0)`
- Register plugins once in `lib/motion/gsap.ts`; keep shared durations and easings in one token file
- Use `useGSAP` with a scoped ref, and `contextSafe` for event-driven tweens, so everything is cleaned up on unmount
- Use `gsap.matchMedia` for desktop, mobile and reduced motion
- Call `ScrollTrigger.refresh()` after fonts and images load
- Animate mainly `transform` and `opacity`
- Pause rendering when a canvas is off screen or the tab is hidden; dispose geometries, materials and renderers
- Smooth scrolling must keep anchor links, keyboard scrolling and dialog scroll locking working. Use native scrolling on touch

## Loading screen
- Minimal, on theme (grid, Space Mono, red accent), CSS-first, no logo or name
- Real content is server-rendered underneath; do not hide it with `opacity: 0`
- Leaves when fonts and the hero are ready, with a hard limit of 1.2 seconds. No fake delay
- Shows once per session, is skipped for reduced motion, and never appears if JavaScript is off

## Performance targets (mobile, throttled)
- LCP under 1.8s, FCP under 1.2s, CLS under 0.05, INP under 200ms
- Lighthouse 95+ in all four categories
- Server Components by default; client components only where there is interaction
- Load Three.js, shaders, Anime.js and below-the-fold code dynamically, after first paint
- LCP must be real text or a prioritized image, never a canvas. Give canvases a fixed size and a static fallback
- Use `next/image` (AVIF/WebP, correct `sizes`, lazy below the fold)
- Cap device pixel ratio at 2, reduce particle count on weak devices
- Report first-load JavaScript size and remove anything unnecessary

## Photos
Put my photos in `public/photos/` and read them from one data file with alt text and captions (street, sky, portraits, nature). Show neat placeholders for any that are missing. Do not use stock or AI-generated photos. Keep the two sketch SVGs.

## SEO and AI readability
- Metadata API: title, description, canonical, Open Graph, Twitter card, generated social image
- `sitemap.xml`, `robots.txt`, semantic HTML with one `h1`
- JSON-LD: `Person` and `ProfilePage`, with STAYORA as `SoftwareSourceCode` and `sameAs` links to GitHub, LinkedIn and LeetCode
- `/llms.txt` (short Markdown summary with links), `/llms-full.txt` and `/index.md` (full profile, skills, projects, education, contact)
- Generate the page, JSON-LD and Markdown files from one data source so they never disagree
- Keep the site URL in an environment variable

## Accessibility and browsers
- Latest two versions of Chrome, Edge, Firefox and Safari, including iOS Safari and Android Chrome
- Full keyboard use, AA contrast, `prefers-reduced-motion` support
- If WebGL fails, show a static fallback and keep the page fully usable

## Rules
- Do not invent projects, reviews, numbers or achievements. Planned projects stay marked as planned
- No console errors or hydration warnings

## Work in phases
1. Show the folder structure and plan, and wait for my approval
2. Static pixel-faithful version with SCSS and content
3. Interactions, then the contact form and database (test that a message is saved)
4. Animations, smooth scroll and WebGL
5. SEO and AI files
6. Test in the browser on desktop and mobile, run a production build and Lighthouse, then report real scores and anything that missed its target
