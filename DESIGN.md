# CloudWise — UI Design Brief

Follow this brief in every UI phase.

## Goal
A startup founder with no cloud knowledge gets an answer in under a minute and can play with "what if".

## Look
- Clean "control room" style: dark by default with a light toggle, one accent colour, large readable numbers.
- One consistent colour for each of the five options, used in every chart, card, and table:
  - On-demand IaaS
  - Reserved IaaS
  - PaaS
  - SaaS
  - On-premise
- Consistent spacing, cards, and typography; no stock gradients or filler text.

## Interaction
- Three-step form (**Workload**, **Data and compliance**, **Review**) with a progress bar and inline validation.
- One-click templates: **College ERP**, **Food delivery**.
- Traffic curve editor: drag the 24 points on a chart, or type exact values in a table.
- Results update instantly as inputs change, using the same pure functions as the API.
- "What if" sliders for users, traffic multiplier, storage, and data out.

## Results Page (in this order)
1. **Recommendation card**: service model, deployment model, and the reason.
2. **Five cost cards** sorted cheapest first, expandable into compute, storage, and transfer.
3. **Elasticity chart** with an hour scrubber and play button: server icons appear and disappear, and SLA breach hours are marked red with a plain explanation.
4. **Money saved** and **waste %** as headline numbers.

## Quality
- Works cleanly at `360px` width.
- Keyboard accessible, good contrast, and never colour alone to show meaning (pair colour with icons, labels, or patterns).
- Loading, empty, and error states on every page.
- Short tooltips for terms such as IaaS, reserved, and SLA breach.
- Respect `prefers-reduced-motion` settings.

## Limits
- Tailwind CSS, Recharts, and Framer Motion only.
- Keep components small and simple so every file is easy to explain in a viva.
- Finish every must-have feature before extra animation.
