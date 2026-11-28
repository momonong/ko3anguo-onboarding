#!/usr/bin/env python3
"""Check site content references and decode every published media asset locally."""

import argparse
import hashlib
import json
from pathlib import Path
from urllib.parse import urlsplit

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
WORLDS = ("gold", "iron", "silver")
ACTORS = {"jiro", "calvin", "aaron", "xiu", "tsai-han-cen", "tsai-yi-chen", "pets"}
FIELDS = {"file", "sourcePage", "sourceImage", "credit", "identityEvidence", "status", "width", "height"}


def public_url(value):
    if not isinstance(value, str) or any(character.isspace() for character in value):
        return False
    try:
        parsed = urlsplit(value)
        return bool(parsed.scheme in {"http", "https"} and parsed.hostname and not parsed.username and not parsed.password)
    except ValueError:
        return False


def inspect(web):
    errors = []
    report = {"web": web.name, "files": {}, "assets": {}, "errors": errors}
    documents = {}
    for path in sorted((web / "content").glob("*.json")):
        try:
            documents[path.stem] = json.loads(path.read_text(encoding="utf-8"), object_pairs_hook=unique_keys)
            report["files"][path.name] = len(documents[path.stem])
        except (OSError, ValueError, TypeError) as error:
            errors.append(f"{path.name}: {error}")
    for name in ("cast", "facts", "guides", "interface", "media-prequels", "media-silver"):
        if name not in documents:
            errors.append(f"Missing or invalid content document {name}.json")

    manifests = {}
    for name, entries in documents.items():
        if not name.startswith("media-"):
            continue
        if not isinstance(entries, dict):
            errors.append(f"{name}.json must contain an object keyed by media ID")
            continue
        for key, entry in entries.items():
            if key in manifests:
                errors.append(f"Duplicate media ID {key} in {name}.json")
            else:
                manifests[key] = entry

    expected = {f"{world}-ensemble" for world in WORLDS}
    cast = documents.get("cast", [])
    actors = set()
    if not isinstance(cast, list):
        errors.append("cast.json must contain a list of actors")
        cast = []
    for actor in cast:
        if not isinstance(actor, dict) or not isinstance(actor.get("id"), str):
            errors.append("Cast entry has no actor ID")
            continue
        actor_id = actor["id"]
        if actor_id in actors:
            errors.append(f"Duplicate actor ID {actor_id}")
        actors.add(actor_id)
        roles = actor.get("roles")
        if not isinstance(roles, list) or not roles:
            errors.append(f"{actor_id}: missing role rows")
            continue
        for role in roles:
            if (not isinstance(role, list) or len(role) != 5 or not isinstance(role[0], str)
                    or type(role[1]) is not int or not 0 <= role[1] < len(WORLDS)
                    or not all(isinstance(name, str) and name.strip() for name in role[2:])):
                errors.append(f"{actor_id}: malformed [media ID, dimension, zh-TW, vi, en] role")
                continue
            role_id, world, *_ = role
            if not role_id.startswith(f"{WORLDS[world]}-"):
                errors.append(f"{actor_id}/{role_id}: media dimension differs from the cast entry")
            if role_id in expected:
                errors.append(f"{actor_id}/{role_id}: media ID is already assigned")
            expected.add(role_id)
    if actors != ACTORS:
        errors.append(f"Cast IDs differ: missing {sorted(ACTORS - actors)}, extra {sorted(actors - ACTORS)}")

    for role_id in sorted(expected - manifests.keys()):
        errors.append(f"No manifest entry for {role_id}")
    report["requiredIds"] = sorted(expected)
    report["sourceCheck"] = "URL syntax, credit and identity evidence. Origin pages are not fetched by this script."
    seen_files = set()
    for key, entry in sorted(manifests.items()):
        try:
            output = inspect_asset(web, key, entry)
            if output.get("file"):
                file = output["file"]
                if file in seen_files:
                    raise ValueError(f"file is already referenced by another media ID: {file}")
                seen_files.add(file)
            report["assets"][key] = output
        except (OSError, ValueError, TypeError) as error:
            errors.append(f"{key}: {error}")
    for world in WORLDS:
        key = f"{world}-ensemble"
        if report["assets"].get(key, {}).get("status") != "verified":
            errors.append(f"Chapter or hero ensemble is unavailable: {key}")
    return report


def unique_keys(pairs):
    data = {}
    for key, value in pairs:
        if key in data:
            raise ValueError(f"Duplicate JSON key {key!r}")
        data[key] = value
    return data


def inspect_asset(web, key, entry):
    if not isinstance(entry, dict) or not FIELDS <= entry.keys():
        raise ValueError("Missing manifest fields")
    evidence = entry["identityEvidence"]
    if not public_url(entry["sourcePage"]) or not isinstance(evidence, str) or not evidence.strip():
        raise ValueError("Missing source page or identity evidence")
    if "publicSourcePage" in entry and not public_url(entry["publicSourcePage"]):
        raise ValueError("Invalid public-facing credit URL")
    if entry["status"] == "unavailable":
        if any(entry[field] is not None for field in ("file", "sourceImage", "width", "height")):
            raise ValueError("Unavailable entry must have null file, source image and dimensions")
        return {"status": "unavailable", "file": None, "reason": evidence, "sourcePage": entry["sourcePage"]}
    if entry["status"] != "verified" or not public_url(entry["sourceImage"]):
        raise ValueError("Expected verified status and a public source image URL")
    if not isinstance(entry["credit"], str) or not entry["credit"].strip():
        raise ValueError("Missing image credit")
    file = entry["file"]
    if not isinstance(file, str) or file != f"media/{key}.webp":
        raise ValueError("Local WebP path must match the media ID")
    path = web / file
    if not path.resolve().is_relative_to((web / "media").resolve()):
        raise ValueError("Media path resolves outside the media directory")
    size = (entry["width"], entry["height"])
    if not all(type(value) is int and value > 0 for value in size):
        raise ValueError("Invalid declared dimensions")
    with Image.open(path) as image:
        if image.format != "WEBP" or image.size != size:
            raise ValueError(f"Decoded {image.format} {image.size}, expected WEBP {size}")
        image.verify()
    with Image.open(path) as image:
        image.load()
    bits = path.read_bytes()
    sha256 = hashlib.sha256(bits).hexdigest()
    if "sha256" in entry and entry["sha256"] != sha256:
        raise ValueError("SHA-256 differs from the manifest")
    return {**entry, "bytes": len(bits), "sha256": sha256}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--web", type=Path, default=ROOT / "web", help="Local directory containing content/ and media/.")
    parser.add_argument("--out", type=Path, help="JSON output path or directory for media-report.json. Default is stdout.")
    args = parser.parse_args()
    report = inspect(args.web)
    report["passed"] = not report["errors"]
    data = json.dumps(report, ensure_ascii=False, indent=2) + "\n"
    if args.out:
        path = args.out if args.out.suffix == ".json" else args.out / "media-report.json"
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(data, encoding="utf-8")
        print(f"{'PASS' if report['passed'] else 'FAIL'} {path}")
    else:
        print(data, end="")
    return 0 if report["passed"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
