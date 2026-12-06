---
name: Arca Systems-to-Web Specimen
description: High-contrast technical specimen system for the Arca programming language, combining uncoated warm stone with obsidian compiler instrumentation.
colors:
  primary: "#c83e2b"
  primary-soft: "#fae8e5"
  secondary: "#1d4ed8"
  neutral-stone: "#f6f5f2"
  neutral-stone-alt: "#eceae4"
  neutral-white: "#fcfcfa"
  ink-carbon: "#141619"
  ink-muted: "#4b5058"
  ink-faint: "#676c75"
  rule-hairline: "#d5d2ca"
  slab-bg: "#111318"
  slab-panel: "#171a21"
  slab-border: "#272c36"
  slab-ink: "#e5e8ef"
  slab-muted: "#939ba8"
typography:
  display:
    fontFamily: "Schibsted Grotesk, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "clamp(2.2rem, 3.8vw, 3.4rem)"
    fontWeight: 800
    lineHeight: 1.08
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Schibsted Grotesk, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "clamp(1.65rem, 2.5vw, 2.2rem)"
    fontWeight: 700
    lineHeight: 1.16
    letterSpacing: "-0.02em"
  body:
    fontFamily: "Source Sans 3, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "JetBrains Mono, ui-monospace, SFMono-Regular, Menlo, monospace"
    fontSize: "0.78rem"
    fontWeight: 500
    lineHeight: 1.55
    letterSpacing: "0.04em"
rounded:
  sharp: "2px"
  control: "4px"
spacing:
  xs: "8px"
  sm: "12px"
  md: "16px"
  lg: "24px"
  xl: "40px"
components:
  button-primary:
    backgroundColor: "{colors.ink-carbon}"
    textColor: "#ffffff"
    rounded: "{rounded.sharp}"
    padding: "12px 18px"
  button-primary-hover:
    backgroundColor: "{colors.primary}"
    textColor: "#ffffff"
  button-secondary:
    backgroundColor: "{colors.neutral-white}"
    textColor: "{colors.ink-carbon}"
    rounded: "{rounded.sharp}"
    padding: "12px 18px"
  code-slab:
    backgroundColor: "{colors.slab-bg}"
    textColor: "{colors.slab-ink}"
    rounded: "{rounded.control}"
  panel-surface:
    backgroundColor: "{colors.neutral-white}"
    textColor: "{colors.ink-carbon}"
    rounded: "{rounded.sharp}"
---

# Design System: Arca Systems-to-Web Specimen

## Overview

**Creative North Star: "Swiss Foundry Specimen & Compiler Lab Bench"**

Arca's web presence treats programming language documentation and benchmark telemetry like calibrated technical instrumentation rather than marketing collateral. Warm uncoated drafting paper surfaces hold dense typographic prose, rule-divided metric grids, and comparative tables, while executable Arca source specimens sit inset on dark obsidian plates engineered for high-contrast lexical scanning.

There are no decorative gradients, ambient glow blobs, glassmorphism blurs, or generic SaaS card grids. Every division comes from crisp 1px hairlines, deliberate negative space, and the chromatic shift between sunlit stone and carbon code slabs.

**Key Characteristics:**
- Uncoated warm stone paper canvas (`#f6f5f2`) paired with carbon charcoal typography (`#141619`).
- Restraint in chromatic accents: Signal Vermilion (`#c83e2b`) exclusively marks Arca benchmark superiority, active states, and error-union sigils (`!` / `?`).
- Tabular monospace alignment (`tabular-nums`) across all latency, throughput, memory, and compiler telemetry figures.
- Sharp architectural edges (`2px` and `4px` radii) bordered by solid 1px hairlines instead of soft drop shadows.

## Colors

Crisp neutral paper surfaces anchor long-form technical reading while dark obsidian compiler slabs isolate interactive code specimens.

### Primary
- **Signal Vermilion** (`#c83e2b`): Used for Arca's lead bar in head-to-head benchmark graphs, primary hover accents, active navigation highlights, and syntax highlighting emphasis.
- **Vermilion Tint** (`#fae8e5`): Soft warm tint used sparingly for hovered or active subtle highlights without breaking paper contrast.

### Secondary
- **Drafting Cobalt** (`#1d4ed8`): Reserved for accessible keyboard `:focus-visible` outlines (`2px solid`) and high-legibility technical indicators.

### Neutral
- **Uncoated Stone** (`#f6f5f2`): Base viewport canvas, sticky header fill, and table header surface.
- **Stone Alternate** (`#eceae4`): Benchmark bar tracks, subtle banded containers, and page footer ground.
- **Drafting White** (`#fcfcfa`): Elevated crisp panel background for benchmark panels, grammar matrices, and quickstart blocks.
- **Carbon Ink** (`#141619`): Primary headings, body lead ink, table metrics, and default primary CTA fill.
- **Slate Muted** (`#4b5058`): Supporting prose, section leads, and secondary labels.
- **Hairline Rule** (`#d5d2ca`): Structural 1px borders dividing hero telemetry, benchmark rows, tables, and matrices.
- **Obsidian Slab** (`#111318`) & **Obsidian Panel** (`#171a21`): Isolated dark surfaces strictly for the custom Arca syntax playground, CLI strips, and grammar code frames (`#e5e8ef` ink).

### Named Rules
**The Paper-First Rule.** Bright saturated hues never occupy full page sections or decorative backdrops; vermilion appears only on verified winning bars, interactive accents, and syntax tokens.

**The Obsidian Containment Rule.** Dark mode surfaces (`#111318` / `#171a21`) belong strictly to executable code editors, CLI snippets, and lexical token inspectors.

## Typography

**Display Font:** `Schibsted Grotesk` (fallback system sans-serif)
**Body Font:** `Source Sans 3` (fallback system sans-serif)
**Label / Code Font:** `JetBrains Mono` (fallback system monospace)

**Character:** Neo-grotesque headings convey crisp structural authority while humanist body copy stays effortless across technical documentation and `JetBrains Mono` locks numbers into vertical alignment.

### Hierarchy
- **Display** (`800`, `clamp(2.2rem, 3.8vw, 3.4rem)`, `1.08`): Hero display title on the landing showcase.
- **Headline** (`700`, `clamp(1.65rem, 2.5vw, 2.2rem)`, `1.16`): Major section titles (Benchmarks, Language Ergonomics, Native Libraries, Quickstart).
- **Body** (`400`, `1rem`, `1.55`): Technical explanations kept under clean measure (`58ch–68ch`).
- **Label / Telemetry** (`500`, `0.78rem`, `1.55`, `0.04em` uppercase on table headers): Tab buttons, file tabs, lexer token chips, and metric subtitles with `font-variant-numeric: tabular-nums`.

## Layout

A centered `1240px` maximum-width column (`min(1240px, 100% - 2.5rem)`) frames all content with predictable vertical rhythm (`3rem–4rem` section spacing) and hairline section dividers. Desktop viewports split the Hero (`0.92fr / 1.08fr` for copy + CLI command against the interactive `ArcaCodeSlab`) and Quickstart (`0.9fr / 1.1fr`), collapsing cleanly into single columns below `980px` and tightening container gutters at `680px`.

## Elevation & Depth

This system uses **zero ambient drop shadows** on paper surfaces. Hierarchy and separation rely exclusively on tonal stepping (`#f6f5f2` canvas vs `#fcfcfa` panels vs `#111318` code slabs) and crisp `1px solid` rules (`#d5d2ca` on stone paper, `#272c36` inside obsidian code slabs). Sticky navigation uses an opaque warm-stone fill rather than backdrop-blur glass.

## Shapes

Sharp machined geometry dominates: `2px` (`--radius-sharp`) for buttons, tables, benchmark tracks, and badges, and `4px` (`--radius-control`) exclusively on standalone code slabs and CLI strips. Proportional benchmark bar fills animate via GPU-composited `transform: scaleX(...)` (`260ms cubic-bezier(0.19, 1, 0.22, 1)`) rather than layout-reflowing `width` transitions.

## Components

### Buttons
- **Shape:** Sharp rectangular corners (`2px` radius).
- **Primary:** Solid `#141619` fill, `#ffffff` ink, `12px 18px` padding; transitions to `#c83e2b` on hover.
- **Secondary:** `#fcfcfa` surface with `1px solid #d5d2ca` hairline border and `#141619` carbon ink.

### Tabs & Mode Switches
- **Style:** Flush segmented button strips anchored by `1px solid #d5d2ca` hairlines.
- **State:** Active state fills `#141619` with white ink on paper surfaces, or `#1d4ed8` / crisp bottom accent on obsidian workbench tabs.

### Interactive Arca Code Slab (`ArcaCodeSlab`)
- Obsidian frame (`#111318`) with file switcher tabs, `Reset` / `Inspect Lexer` / `Copy` controls, synchronized line-number gutter (`#0d0f13`), pixel-locked transparent `<textarea>` over rendered `<pre>` tokens generated by the from-scratch Arca lexer (`tokenizeArca`), optional 48-token lexer stream chip drawer, and live telemetry footer (`0 extern fn` audit).

### Audited Benchmark Bench (`BenchmarkBench`)
- Segmented snapshot switch (`Unloaded M1 Peak` vs `Post-Track-3 Audit`), 4-workload tab selector, proportional GPU-scaled horizontal bar tracks (`scaleX`), monospace right-aligned readouts, and a 6-cell summary strip.

## Do's and Don'ts

### Do:
- **Do** preserve `1px solid #d5d2ca` hairlines as the primary structural separator across paper sections.
- **Do** enforce `font-variant-numeric: tabular-nums` and `JetBrains Mono` on all benchmark figures, token counts, and byte sizes.
- **Do** animate horizontal bars using `transform: scaleX(...)` with `transform-origin: left center`.

### Don't:
- **Don't** add `backdrop-filter` blur, ambient box shadows, gradient text fills, or decorative glow shapes.
- **Don't** introduce external third-party syntax highlighters; all `.arca` code rendering flows through `tokenizeArca` in `web/src/lib/arcaHighlighter.ts`.
- **Don't** let copy drift from real verified Arca syntax (`.`, `let mut`, no semicolons, `T ! E`, backtick `${...}` templates, `0 extern fn`).
