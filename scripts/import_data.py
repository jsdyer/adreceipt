"""Reproduce this edition from verified sources. Only network checks use --fetch."""

import argparse, csv, hashlib, io, json, re, urllib.request, zipfile
from decimal import Decimal
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CONFIG = json.loads((ROOT / "scripts/edition.json").read_text())
ARCHIVE = ROOT / "archive" / CONFIG["checked"]


def rows(blob):
    return list(csv.reader(io.StringIO(blob.decode("utf-8-sig"))))


def ensure(condition):
    if not condition:
        raise ValueError(
            "Unexpected source coverage, field or control total. Review before publication."
        )


def authenticate(blob, source):
    if hashlib.sha256(blob).hexdigest() != source["sha256"]:
        raise ValueError("Changed source " + source["file"] + " requires a new edition")
    return blob


def read_inputs(fetch):
    parts = []
    for src in CONFIG["sources"]:
        if fetch:
            with urllib.request.urlopen(
                urllib.request.Request(
                    src["url"],
                    headers={
                        "User-Agent": "Mozilla/5.0 (compatible; CoolCode.ca public data check)"
                    },
                ),
                timeout=75,
            ) as response:
                content = response.read()
        else:
            content = (ARCHIVE / src["file"]).read_bytes()
        parts.append(authenticate(content, src))
    return parts


def transform(parts):
    header, *body = rows(parts[0])
    ensure(
        len(body) == 2121
        and len(header) == 15
        and header[-1].startswith("Expenditures")
    )
    data = [
        [
            "fiscal_year",
            "department",
            "media",
            "type",
            "audience",
            "language",
            "CAD",
            "manager",
            "department_id",
            "record",
        ]
    ]
    for i, r in enumerate(body, 2):
        ensure(
            len(r) == 15
            and r[6] in ["Internet", "Television", "Print", "Out-of-home", "Radio"]
        )
        d = Decimal(r[14])
        ensure(d == d.quantize(Decimal(".01")))
        data.append(
            [r[1], r[2], r[6], r[8], r[10], r[12], format(d, ".2f"), r[4], r[0], i]
        )
    latest = [r for r in data if r[0] == "2023-2024"]
    ensure(sum(Decimal(r[6]) for r in latest) == Decimal("60746596.05"))
    ensure(
        sum(Decimal(r[6]) for r in latest if r[2] == "Internet")
        == Decimal("39175815.03")
    )
    return data


def generate(parts):
    data = transform(parts)
    ensure(len(data) > 1 and all(len(r) == len(data[0]) for r in data))
    dest = io.StringIO()
    csv.writer(dest, lineterminator="\n").writerows(data)
    game = CONFIG["game"]
    ensure(all(type(game[k]) is int and game[k] > 0 for k in ["rounds", "rowsPerPage"]))
    first, last, medium = game["first"]
    ensure(
        first != last
        and all(
            any(r[0] == y and r[2] == medium for r in data[1:]) for y in [first, last]
        )
    )
    series = {
        "game": game,
        "fields": data[0],
        "rows": data[1:],
        "checked": CONFIG["checked"],
        "presets": CONFIG["presets"],
    }
    return {
        "series.json": json.dumps(series, ensure_ascii=False, separators=(",", ":"))
        + "\n",
        "series.csv": dest.getvalue(),
    }


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--check", action="store_true")
    cli.add_argument("--fetch", action="store_true")
    args = cli.parse_args()
    exports = generate(read_inputs(args.fetch))
    for name, body in exports.items():
        path = ROOT / "web" / name
        if args.check:
            ensure(path.read_text() == body)
        else:
            temp = path.with_suffix(".tmp")
            temp.write_text(body)
            temp.replace(path)
    print(
        "Verified",
        CONFIG["period"],
        len(json.loads(exports["series.json"])["rows"]),
        "records",
    )


if __name__ == "__main__":
    main()
