# War Modpack: Design Decisions

Decided 2026-11-28. NeoForge 1.21.1.

## Players & hosting
- Small group (2–8), mostly **solo nations** (each player or pair is its own country).
- Hosted by one player (LAN / e4mc). The world only runs while the host plays.

## Nations & teams
- **FTB Teams = nation.** Membership is mirrored to an OPAC party by a KubeJS script, so claims and alliances follow the FTB Team.
- Quest progress is shared per nation (FTB Team).
- **Alliances:** if anyone declares war on a nation, that nation's allies automatically join the war against the attacker.

## Claims (Open Parties and Claims)
- Claims fully protect blocks **until war is declared** between the two nations.
- Claims are **bought with coins**: rising price per chunk, plus **daily upkeep** per chunk. Unpaid upkeep means losing the outer claims. Conquered chunks count toward upkeep too.
- No protection for new nations, and no offline protection.

## War system (custom, KubeJS)
- **Declare:** costs Numismatics coins (a fixed amount, paid from the nation's bank). No warmup; it takes effect instantly.
- **During war:** the warring nations (plus auto-joined allies) can damage each other's claims around the clock, whether players are online or not.
- **Occupation:** tiered war flags. If a flag survives in enemy land, the area becomes occupied.
  - Basic flag: 1×1 chunk, 10 min (wool + iron)
  - Industrial flag: 3×3 chunks, 20 min (basic flag + Create precision mechanism, brass, IE steel)
  - Military HQ flag: 5×5 chunks, 30 min (industrial flag + IE electronics, steel plates)
  - Only the flag-planting nation's enemy's chunks in range count. Max 3 active flags per nation.
  - Countdown pauses while the flag's chunk is unloaded. Breaking or blowing up the flag cancels it.
  - A flag planted in your own land **liberates** your occupied chunks in range.
  - Values in `kubejs/startup_scripts/war_00_config.js`.
- **End:** only by surrender or a mutually agreed peace treaty.
- **Spoils:** occupied chunks transfer automatically, the treaty can add or hand back chunks (e.g. `/war cede`), and reparations are paid in coins.

## PvP & death
- PvP is allowed in the wild. No PvP inside claims unless the two nations are at war.
- Falcon's Downed: players get knocked down before dying.
- **Death:** keep inventory inside your own nation's claims, drop everything elsewhere.

## Economy (Create: Numismatics)
- Money comes from:
  1. **Minting** coins from metal with Create machines (KubeJS recipes)
  2. **Selling goods** at a neutral spawn market hub with **dynamic prices** (the more of a good is sold, the lower its price, so nations specialize)
- No coin rewards from quests.

## Progression
- **All recipes are available from the start.** Eras are gated by what the recipes need, not by locks.
- Superb Warfare tiers:
  - Era 1 (basic crafting): pistols, rifles
  - Era 2 (Create mechanisms / IE steel): SMGs, mortars, light vehicles
  - Era 3 (heavy production lines): tanks, helicopters, missiles
- **Ammo:** hand recipes are expensive, Create production lines make it cheaply in bulk.
- FTB Quests: era progression guide (Founding → Industry → Mechanized War → Air & Sea). Quests guide players; they don't lock anything.

## World
- **Continents** worldgen, with a **15k × 15k** world border. Oceans between landmasses make naval and air logistics central.
- Ores use the normal, balanced distribution.
- Infinite ore:
  - Create Ore Excavation veins (fixed locations, so they're worth claiming) plus the IE Excavator
  - Mystical Agriculture: every ore is available, but seeds need factory-made ingredients (KubeJS)
