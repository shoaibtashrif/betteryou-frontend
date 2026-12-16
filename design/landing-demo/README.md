# Landing phone animation

Source: Figma `alblH9qbfjR91tjw35KHIZ`, timeline `776:29511` (25.5 seconds).
The exported JSX layers and original motion tracks are retained here. Frame names
Planner/Tracker in Figma actually contain incoming/active call screens. The demo
plays chat → incoming call → active call → calendar, as authored in Figma.

The public demo is isolated HTML/CSS, not the real app. It makes no backend calls.
All artwork/fonts are local. Parent controls pause/resume it via same-origin
messages. Reduced-motion users get a static chat view. Only this exact demo HTML
path allows same-origin framing; application pages retain DENY framing headers.

Regenerate HTML/motion CSS from the repository root:

    node frontend/scripts/build-landing-demo.cjs

If utility classes in the JSX change, compile `utilities.css` with Tailwind CLI
4.1.18 in a temporary tooling directory. Import `tailwindcss` and point `@source`
to the generated `frontend/public/demos/landing/index.html`. No Tailwind or motion
runtime is needed by the application. Layout, resolved Figma color variables,
fonts and playback code live beside the generated HTML in `public/demos/landing`.

Header/copy/phone entrance tracks are implemented in `landing.module.css` using
the same Figma timings and easing. The small device shell and status row are CSS;
message, call, calendar, composer and navigation content are exported layers.
