"""Forecast first affordable sessions for a planned sequence of upgrades."""


def integer(value, label, minimum):
    if type(value) is not int or value < minimum:
        raise ValueError(f"{label} must be an integer of at least {minimum}")
    return value


def analyze(data):
    balance = integer(data["starting_balance"], "starting_balance", 0)
    income = integer(data["income_per_session"], "income_per_session", 0)
    limit = integer(data["sessions"], "sessions", 0)
    upgrades = data["upgrades"]
    if not isinstance(upgrades, list):
        raise ValueError("upgrades must be an ordered list")
    seen = set()
    for item in upgrades:
        name = item["name"]
        if not isinstance(name, str) or not name.strip() or name in seen:
            raise ValueError("upgrades need unique nonempty names")
        seen.add(name)
        integer(item["cost"], "cost", 0)
        integer(item["income_bonus"], "income_bonus", 0)
    session = 0
    bought = []
    for item in upgrades:
        gap = max(0, item["cost"] - balance)
        if gap and income == 0:
            break
        wait = (gap + income - 1) // income if gap else 0
        if session + wait > limit:
            break
        balance += wait * income - item["cost"]
        session += wait
        income += item["income_bonus"]
        bought.append({"name": item["name"], "session": session, "balance_after": balance})
    return {"purchases": bought, "end_balance": balance + (limit-session)*income,
            "end_income_per_session": income, "pending": [u["name"] for u in upgrades[len(bought):]]}


if __name__ == "__main__":
    import argparse
    import json
    from pathlib import Path

    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path, help="path to a JSON input file")
    args = parser.parse_args()
    try:
        payload = json.loads(args.input.read_text(encoding="utf-8"))
        if not isinstance(payload, dict):
            raise ValueError("input must be a JSON object")
        report = analyze(payload)
    except (OSError, ValueError, KeyError, TypeError) as error:
        parser.exit(2, f"Invalid input: {error}\n")
    print(json.dumps(report, indent=2))
