/# Integration prompt (give this to the opencode agent)

The `data/` folder was updated. Read `data/VERIFICATION.md` first. Then make these changes, keeping the stack in AGENTS.md. Do not edit any command text.

1. **Schema/types/Zod:** tasks now may have `verifiedOn` (YYYY-MM-DD). Managers have `packs: string[]`, categories have `pack: string`. Add `data/packs.json` (`id, name, description, ordering: "speed"|"listed", default?`). Manager `kind` is now free-form: package-manager, runtime, version-manager, framework-cli, tool.
2. **Packs UI:** add a pack switcher at the top of the sidebar (JavaScript default, Node.js versions, Next.js, llama.cpp). Sidebar categories, search results and manager chips only show items in the active pack. Persist the choice in local storage. Search stays within the active pack, with a "search all packs" toggle.
3. **Ordering:** if `pack.ordering === "speed"` sort variants by `variant.speedRank ?? manager.speedRank`; if `"listed"` keep the order in the data file.
4. **Manager chips:** derive from variants of the visible tasks, not from managers.json, so llama/Next.js chips never appear in the JS pack.
5. **Icons:** category `icon` is a lucide name. Resolve it with a map; if missing, fall back to a generic `Folder` icon. Never crash on an unknown icon.
6. **Verified filter:** `verified` is now a real value. Show a "Verified" badge with the `verifiedOn` date in a tooltip. Replace the "Hide unverified" toggle with a three-state filter: All / Verified only / Unverified only. Unverified commands get a small "unverified — check the official docs" marker, but stay visible by default.
7. **Placeholders:** commands now contain `<model.gguf>`, `<port>`, `<tokens>`, `<hf-repo>` etc. Keep the existing placeholder highlighting; extend its regex to any `<...>` token. The copy button copies the text as-is.
8. **Notes:** show `minVersion` as "Requires ≥ X" and `caveat` as a warning line.
9. **AGENTS.md:** change rule 1 to: "Never invent commands. New or changed entries are `verified:false` until checked against official docs; then set `verified:true` and `verifiedOn`."
10. **Tests:** update `scripts_check_data.py` (included) usage; add Vitest tests for pack filtering, speed vs listed ordering, the verified filter, and the icon fallback. Run `python3 scripts_check_data.py data` and the full test suite before finishing.
