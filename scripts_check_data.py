import glob
import json
import os
import re
import sys

if len(sys.argv) != 2:
    print("usage: python3 scripts_check_data.py <data-directory>")
    sys.exit(2)

root = sys.argv[1]
managers = json.load(open(os.path.join(root, "managers.json")))
cats = json.load(open(os.path.join(root, "categories.json")))
packs = json.load(open(os.path.join(root, "packs.json")))
schema = json.load(open(os.path.join(root, "schema", "task.schema.json")))

manager_ids = {m["id"] for m in managers}
cat_ids = {c["id"] for c in cats}
pack_ids = {p["id"] for p in packs}
assert len(manager_ids) == len(managers), "duplicate manager ids"
assert len(cat_ids) == len(cats), "duplicate category ids"
assert len(pack_ids) == len(packs), "duplicate pack ids"

task_props = set(schema["$defs"]["task"]["properties"])
task_required = set(schema["$defs"]["task"]["required"])
var_props = set(schema["$defs"]["variant"]["properties"])
var_required = set(schema["$defs"]["variant"]["required"])
id_re = re.compile(schema["$defs"]["task"]["properties"]["id"]["pattern"])
date_re = re.compile(schema["$defs"]["task"]["properties"]["verifiedOn"]["pattern"])

errors = []
ids = set()
count = 0
per_cat = {}
variants_total = 0

for pack in packs:
    if pack.get("ordering") not in ("speed", "listed"):
        errors.append(f"{pack['id']}: bad ordering {pack.get('ordering')!r}")
    if set(pack) - {"id", "name", "description", "ordering", "default"}:
        errors.append(f"{pack['id']}: unknown pack keys")
if len([p for p in packs if p.get("default")]) > 1:
    errors.append("more than one pack is marked default")

for cat in cats:
    if cat.get("pack") not in pack_ids:
        errors.append(f"{cat['id']}: unknown pack {cat.get('pack')}")
for manager in managers:
    if not isinstance(manager.get("kind"), str) or not manager["kind"].strip():
        errors.append(f"{manager['id']}: missing kind")
    for pack_id in manager.get("packs", []):
        if pack_id not in pack_ids:
            errors.append(f"{manager['id']}: unknown pack {pack_id}")

for path in sorted(glob.glob(os.path.join(root, "tasks", "*.json"))):
    data = json.load(open(path))
    fname = os.path.basename(path)[:-5]
    if fname not in cat_ids:
        errors.append(f"{path}: file name is not a category id")
    for t in data:
        count += 1
        tid = t.get("id")
        if set(t) - task_props:
            errors.append(f"{tid}: unknown task keys {set(t) - task_props}")
        if task_required - set(t):
            errors.append(f"{tid}: missing {task_required - set(t)}")
        if not id_re.match(tid or ""):
            errors.append(f"{tid}: bad id format")
        if tid in ids:
            errors.append(f"{tid}: duplicate id")
        ids.add(tid)
        if t["category"] not in cat_ids:
            errors.append(f"{tid}: unknown category {t['category']}")
        if t["category"] != fname:
            errors.append(f"{tid}: category {t['category']} is in file {fname}")
        if not isinstance(t["verified"], bool):
            errors.append(f"{tid}: verified must be boolean")
        if t["verified"] and "verifiedOn" not in t:
            errors.append(f"{tid}: verified true needs verifiedOn")
        if not t["verified"] and "verifiedOn" in t:
            errors.append(f"{tid}: verifiedOn set on unverified task")
        if "verifiedOn" in t and not date_re.match(t["verifiedOn"]):
            errors.append(f"{tid}: verifiedOn must be YYYY-MM-DD")
        per_cat[t["category"]] = per_cat.get(t["category"], 0) + 1
        seen = set()
        for v in t["variants"]:
            variants_total += 1
            if set(v) - var_props:
                errors.append(f"{tid}: unknown variant keys {set(v) - var_props}")
            if var_required - set(v):
                errors.append(f"{tid}: variant missing {var_required - set(v)}")
            if v["manager"] not in manager_ids:
                errors.append(f"{tid}: unknown manager {v['manager']}")
            if v["manager"] in seen:
                errors.append(f"{tid}: duplicate manager {v['manager']}")
            seen.add(v["manager"])
            if not v["command"].strip():
                errors.append(f"{tid}: empty command")
            if "\n" in v["command"]:
                errors.append(f"{tid}: newline in command")
            if "note" in v and not v["note"].strip():
                errors.append(f"{tid}: empty note")

for needed in ["install-frozen", "cache-clear", "exec-run-once", "remove-dependency"]:
    if needed not in ids:
        errors.append(f"PROMPTS.md refers to missing id {needed}")
if not any(i.startswith("workspaces-") for i in ids):
    errors.append("no workspaces tasks")

empty = cat_ids - set(per_cat)
if empty:
    errors.append(f"categories without tasks: {empty}")

print("packs:", len(packs), "tasks:", count, "variants:", variants_total)
print("per category:", per_cat)
if errors:
    print("ERRORS")
    for e in errors:
        print(" -", e)
    sys.exit(1)
print("OK: all checks passed")
