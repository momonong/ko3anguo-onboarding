"""Check the published subpath against the exact static bundle using verified TLS."""
from __future__ import annotations

import argparse
import hashlib
import json
import re
import socket
import ssl
import sys
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import urlencode
from urllib.request import HTTPSHandler, Request, build_opener

ROOT = Path(__file__).resolve().parents[1]
HOST = "momonong.me"
BASE = f"https://{HOST}/ko3anguo/"


def get(path: str, context: ssl.SSLContext, *, language: str | None = None) -> tuple[dict, bytes]:
    url = BASE.rstrip("/") if path == "." else BASE + path
    if language:
        url += "?" + urlencode({"lang": language})
    request = Request(url, headers={"Accept-Encoding": "identity", "User-Agent": "ko3anguo-site-inspect/1"})
    try:
        response = build_opener(HTTPSHandler(context=context)).open(request, timeout=15)
    except HTTPError as error:
        response = error
    with response:
        raw = response.read(8 * 1024 * 1024)
        return {"path": path or "/", "status": response.status, "url": response.geturl(),
                "type": response.headers.get_content_type(), "bytes": len(raw)}, raw


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, required=True)
    args = parser.parse_args()
    bundle = ROOT / "dist/ko3anguo"
    expected = (bundle / "index.html").read_bytes()
    release = re.search(rb'name="guide-release" content="([a-f0-9]+)"', expected)[1].decode()
    audit = {"checkedAt": datetime.now(timezone.utc).isoformat(), "base": BASE, "release": release,
             "entry": [], "resources": [], "passed": False}
    ctx = ssl.create_default_context()
    try:
        with socket.create_connection((HOST, 443), timeout=10) as tcp:
            with ctx.wrap_socket(tcp, server_hostname=HOST) as tls:
                audit["tls"] = {"verified": True, "protocol": tls.version(), "expires": tls.getpeercert()["notAfter"]}
        for path in (".", ""):
            entry, body = get(path, ctx)
            entry["releaseMatches"] = f'name="guide-release" content="{release}"'.encode() in body
            audit["entry"].append(entry)
        if not all(e["status"] == 200 and e["releaseMatches"] for e in audit["entry"]):
            raise ValueError("The requested public route does not serve this release")
        shared, body = get(".", ctx, language="en")
        audit["share"] = shared
        shared["languagePreserved"] = shared["url"] == BASE + "?lang=en"
        shared["releaseMatches"] = f'name="guide-release" content="{release}"'.encode() in body
        if shared["status"] != 200 or not shared["languagePreserved"] or not shared["releaseMatches"]:
            raise ValueError("The public short URL does not open the requested language release")

        def check(file: Path) -> dict:
            path = file.relative_to(bundle).as_posix()
            entry, data = get(path, ctx)
            entry["sha256"] = hashlib.sha256(data).hexdigest()
            entry["matchesBundle"] = data == file.read_bytes()
            return entry

        assets = [f for f in sorted(bundle.rglob("*")) if f.is_file() and f.name != "index.html"]
        with ThreadPoolExecutor(max_workers=4) as pool:
            audit["resources"] = list(pool.map(check, assets))
        audit["passed"] = all(e["status"] == 200 and e["matchesBundle"] for e in audit["resources"])
    except (OSError, ValueError) as error:
        audit["error"] = str(error)
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(json.dumps(audit, indent=2, ensure_ascii=False) + "\n")
    print(f"{'PASS' if audit['passed'] else 'PENDING'} {BASE} "
          f"HTTP {[e['status'] for e in audit['entry']]} · {len(audit['resources'])} assets")
    return 0 if audit["passed"] else 1


if __name__ == "__main__":
    sys.exit(main())
