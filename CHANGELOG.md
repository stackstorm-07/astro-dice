# Changelog

## 2.0: Tufted table edition

**Look and feel (from the reference images)**
* New theme: cream tufted cushion table, ivory dice with dark-red symbols, soft blue shadows,
  white rounded buttons, *Uncial Antiqua* titles and *EB Garamond* text.
* Full-screen dice table: the dice are thrown over the whole screen, hop, slow down, bounce off the
  screen edges and off each other, then land on the rolled faces.
* Results panel in the reference layout (house title and meaning, planet row and sign row with glyphs),
  with **Close** and **Restart game** buttons.
* After closing, the dice stay where they landed: *View reading*, *Roll again*, *New question*.
* Dice gather back to the centre on restart.
* Fonts bundled, so symbols look the same on every phone and computer.

**Prediction engine**
* Context detection beyond three areas: **11 domains, 37 sub-domains** (love, family, friends, academics,
  career, money, health, self, decisions, spirituality, creativity) plus *General Life Path*.
* The detected context is shown live while typing, and the player can change it.
* Each sub-domain has a **psychology concept with its source**, an insight and a practical tip.
* **Traditional astrology rules:** essential dignity (domicile, exaltation, detriment, fall, peregrine),
  benefic/malefic nature, planetary joys, angular/succedent/cadent houses, the difficult places
  (6, 8, 12), Latin and Hellenistic house names, element temperament and Jungian function.
* **Cosmic tone meter** and a yes/no lean for "Will…/Should…" questions.
* **Cosmic theme** and **central message**, built from the three dice.
* "Across your life" table: relationships, education, career, personal growth, challenges.
* An expandable list of the rules that were applied, so the reading can be checked.

**Data and sound**
* Every reading is saved automatically; it can be reopened, deleted one at a time, copied as JSON, or all cleared
  (in-page confirmation).
* Storage errors (private browsing) no longer break the game.
* Sound slots: added `detect`, `dice-hit`, `message`, `close`. The ambient loop and mute setting are kept.

**Quality**
* 11 unit tests (dignity table, element/modality cycle, houses, detection, example reading, joys, overrides).
* New diagrams: architecture, workflow, prediction engine / domain map.
* Fixed: history glyphs overlapping text; dice too large on wide screens; dice clipping at screen edges.

## 1.0: First version
* Purple/teal cosmic theme, three 3D dice in a row, five screens (welcome, question, roll, reveal, reading).
* Focus areas: auto-detect, relationships, academics, career.
* Save, copy, roll again, restart; localStorage history; 11 sound slots; GitHub Pages workflow.
