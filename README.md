# Deepak Kumar, 3D portfolio

**Live site: [portfolio-auto-teal.vercel.app](https://portfolio-auto-teal.vercel.app/)**

[![A toy Bengaluru seen from behind an auto-rickshaw](public/og.jpg)](https://portfolio-auto-teal.vercel.app/)

Ride an auto-rickshaw through a toy Bengaluru. Scroll for the tour, or take the wheel and drive. Eight stops, from sunrise to night.

## Run

```
npm install
npm run dev      # http://localhost:5183
npm run build    # type-check, then build to dist/
npm run preview  # serve the build
```

## Change things

| What | Where |
| --- | --- |
| Words, links, skills, projects | `src/content.ts` |
| Where each stop stands, and its camera | `src/world/layout.ts` |
| The eight buildings | `src/world/places.ts` |
| The auto | `src/world/auto.ts` |
| Trees, houses, lake and street life | `src/world/trees.ts`, `houses.ts`, `scenery.ts` |
| Time of day and weather | `src/world/sky.ts` |
| Cards, bar and buttons | `src/ui`, `src/styles.css` |
| The letters of the name | `npm run letters` |

Add [`#page`](https://portfolio-auto-teal.vercel.app/#page) to the address for the same content as a plain, printable page.

## How it stays quick

Every model is drawn in code with one small kit (`src/world/kit.ts`). The same instructions build three versions: full detail up close, a simpler one far off, and plain shapes that only cast the shadow. Trees are drawn in batches and only when in sight. Sharpness steps down on machines that cannot keep up.
