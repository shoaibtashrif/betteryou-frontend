# Landing page review — implementation checklist

Source: `Landing Page (1).pdf`, 20 pages, Figma master `1082:35394` (1440 × 11497). The seven original attachments are in `reference/`. Work is scoped to the standalone `betteryou-frontend`; API, authentication, billing and voice services remain connected through the existing interfaces.

| PDF | Section / node | Requested correction and verification |
| --- | --- | --- |
| 1–2 | All | Use measured 1440px master; teal #2A9DBF for specified CTAs/headings only. Keep #4A9BE0 timeline accent. |
| 3 | Ridge / 1082:39189 | Original single central summit; full-width 1440×120, y10804, no tiling, overlap footer 20px. |
| 4 | Hero / 1082:36574 | 900px section; 28px hero corners. Trial 170×46 at (1214,46); signup 155×46 at (133,627). Match fonts, mountain crop and resting phone. |
| 5 | Statement / 1082:37117 | Bar (120,980),1200×35; statement (220,1184.8),1000×245; logo and original corner dots visible. |
| 6 | Timeline / 1082:37394 | Restore Planner/Tracker mockups; Quick call; Day 21 review. Five 230.4×300 visuals at y2027,20px radius (Review24). Match original illustrations, rail, copy. |
| 7 | Features / 1082:37550 | Solid teal never forgets; grid (120,2895),1200×540; 380×250 side cards,r24,row gap20; original dotted centre. |
| 8 | Chat / 1082:37703 | Replace whole-section image with selectable accessible text plus separate illustration; card634×555,art542×560,y3815,gap24,r20. |
| 9 | Summit / 1082:37732 | Original vector slopes,trail,flag,milestones; banner1200×420 at(120,4487); CTA236×52 at(192,4807). |
| 10 | Calls / 1082:37757 | Teal heading; schedule477×226 at(120,5428.5); art667×671 at(653,5077); r20; original phone icon. |
| 11 | Metrics / 1082:37792 | 10 min unwrapped; columns x508/708/1088,w200/380/220; charts bottom aligned y6352;10 min/$0 at white55%. |
| 12,20 | Goals / 1082:38358 | After metrics; three74px rows,first y6784 x−90; clipped scrolling duplicated rows with edge fades; all16 named colours,40px icon circle,white28% highlight; original glyphs; selected Call mum white/Added badge; restore Meditate5min. |
| 13 | Support / 1082:38487 | Heading52px,teal second line; cards384×406 atx120/528/936,y7496,r20; images366×262,inset9,r14. |
| 14 | Testimonials / 1082:38509 | Cards386.67×231 at y8306,gap20,r24,next card x1340. User confirmed preview examples; label clearly, no claim of approved customer endorsements. |
| 15 | Pricing / 1082:38518 | After testimonials; row1200px y9005; plans384×516,gap24,r24(Pro28); toggle beside heading; preserve monthly/yearly behaviour and registration destinations. |
| 16 | FAQ / 1082:38600 | Teal answered straight;left(120,9769);accordion(580,9769),740×439;first open;corner texture;keyboard operation. |
| 17 | CTA/footer / 1082:38734 | Teal final line;sample198×52 at(621,10712);tick texture;navybase;darkbuttonfills;paleemail;55%secondarylinks;291pxwordmark clipped at y11247 in1440×250. |
| 18 | Hero motion | Retain chat→incoming→active→planner sequence. Expand active-call view only into desktop right half, keep headline/nav/signup visible;return handset size for planner;two loops,pause,reduced motion. |
| 19 | Acceptance |1440px CSS width,DPR1,100%zoom,fonts/imagesloaded,chatframe,monthlypricing,firstFAQopen,initialchips. Before/after PNGs,unscaledsizecomparison,overlay/difference and per-section counts;mobilechecks;anchors,goals,billing,registration,legal links,motion. |

## Verification notes

Implementation and measured results will be recorded here after browser checks. Exact pixel equality is not presumed; deviations from the supplied image will be reported.
