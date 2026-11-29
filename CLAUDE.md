# Modpack Context
- **Minecraft Version:** 1.21.1
- **Mod Loader:** NeoForge
- **Folder Structure:** `mods/` contains installed mod JARs, `config/` holds mod configs and quest files, `logs/latest.log` has runtime errors.

- **Design:** All gameplay decisions are in `DESIGN.md`. Follow them and keep that file updated.

# Rules for Claude Code
1. Before writing item IDs in quests or recipes, verify the exact mod namespace from `mods/` or existing config files—never guess item IDs.
2. When editing FTB Quests (`.snbt`) or KubeJS (`.js`), strictly preserve existing indentation, brackets, and hex ID formats.
3. Keep quests progression-focused (milestones and mechanics) rather than tedious checklists.
4. When debugging crashes, inspect `logs/latest.log` or the newest file in `crash-reports/` first.
5. Never download or install mods yourself. When a mod should be added, give the user a list (mod name, Modrinth/CurseForge link, and why it's needed). The user downloads and installs the mods themselves.
6. Always commit when done with a change, commiting in between changes is welcome too
