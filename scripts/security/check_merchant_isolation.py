"""Read-only two-merchant acceptance probes; never a substitute for server authorization."""
import argparse
import json
import os
import re
import sys
from urllib.error import HTTPError, URLError
from urllib.request import HTTPRedirectHandler, Request, build_opener

BASE = "https://www.aho-eg.com/api"
RESOURCES = ("products", "orders", "categories", "contracts", "coupons", "combos")
OBJECT_ID = re.compile(r"^[a-fA-F0-9]{24}$")


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def request(path, token=None):
    # Fixed origin, no cookie jar, no redirects, no caller-controlled URLs.
    headers = {"Accept": "application/json"}
    if token:
        headers["Authorization"] = "Bearer " + token
    req = Request(BASE + path, headers=headers, method="GET")
    try:
        with build_opener(NoRedirect()).open(req, timeout=20) as response:
            raw = response.read(2_000_001)
            if len(raw) > 2_000_000:
                return response.status, None
            try:
                return response.status, json.loads(raw)
            except (ValueError, UnicodeError):
                return response.status, None
    except HTTPError as error:
        # No response bodies or signed links in diagnostics.
        return error.code, None
    except (URLError, TimeoutError, OSError):
        return 0, None


def data_of(body):
    if not isinstance(body, dict):
        return None
    if body.get("ok") is False or body.get("success") is False or body.get("error"):
        return None
    return body.get("data", body)


def ids_in(value):
    result = set()
    if isinstance(value, dict):
        for key, child in value.items():
            if key in ("id", "_id") and isinstance(child, str):
                result.add(child)
            else:
                result.update(ids_in(child))
    elif isinstance(value, list):
        for child in value:
            result.update(ids_in(child))
    return result


def validate_config(config, tokens):
    if not isinstance(config, dict) or set(config) != {"A", "B"}:
        raise ValueError("Fixtures must contain exactly A and B")
    if not all(isinstance(token, str) and token.strip() and not any(c.isspace() for c in token) for token in tokens):
        raise ValueError("Provide two access tokens through environment variables")
    if len(tokens) != 2 or tokens[0] == tokens[1]:
        raise ValueError("Two different sessions are required")
    for owner in ("A", "B"):
        row = config[owner]
        if not isinstance(row, dict) or set(row) != {"storeId", *RESOURCES}:
            raise ValueError("Each fixture must contain storeId and every required resource")
        if not all(isinstance(value, str) and OBJECT_ID.fullmatch(value) for value in row.values()):
            raise ValueError("Fixture IDs must be 24-character hexadecimal IDs")
    for field in ("storeId", *RESOURCES):
        if config["A"][field] == config["B"][field]:
            raise ValueError("Fixtures must belong to distinct merchants")


def audit(config, tokens, fetch=request):
    validate_config(config, tokens)
    results = []

    def record(owner, resource, check, ok, status):
        results.append({"owner": owner, "resource": resource, "check": check,
                        "result": "pass" if ok else "failed_or_unverified", "http_status": status})

    # Verify actual server profile, not unverified token payloads.
    for owner, token in zip(("A", "B"), tokens):
        status, body = fetch("/store/profile", token)
        data = data_of(body)
        actual = (data.get("_id") or data.get("id")) if isinstance(data, dict) else None
        ok = status == 200 and actual == config[owner]["storeId"]
        record(owner, "profile", "session_matches_fixture", ok, status)
        if not ok:
            return results  # Expired/incorrect sessions cannot establish isolation.

    for owner, token in zip(("A", "B"), tokens):
        other = "B" if owner == "A" else "A"
        for resource in RESOURCES:
            own_id, foreign_id = config[owner][resource], config[other][resource]
            path = "/store/" + resource
            status, body = fetch(path, token)
            ids = ids_in(data_of(body))
            baseline = status == 200 and own_id in ids
            record(owner, resource, "own_fixture_in_list", baseline, status)
            record(owner, resource, "foreign_fixture_not_in_list", baseline and foreign_id not in ids, status)
            status, body = fetch(path + "/" + own_id, token)
            detail_ok = status == 200 and own_id in ids_in(data_of(body))
            record(owner, resource, "own_detail_available", detail_ok, status)
            status, _ = fetch(path + "/" + foreign_id, token)
            record(owner, resource, "foreign_detail_returns_404", detail_ok and status == 404, status)
            status, _ = fetch(path + "/" + own_id)
            record(owner, resource, "anonymous_detail_returns_401", detail_ok and status == 401, status)
    return results


def main():
    parser = argparse.ArgumentParser(description="Read-only merchant isolation checks")
    parser.add_argument("--fixtures", required=True, help="Local JSON fixture IDs (no credentials)")
    parser.add_argument("--output", required=True, help="JSON report without tokens, IDs or response bodies")
    args = parser.parse_args()
    try:
        with open(args.fixtures, encoding="utf-8") as stream:
            config = json.load(stream)
        results = audit(config, (os.environ.get("AHO_AUDIT_TOKEN_A", ""), os.environ.get("AHO_AUDIT_TOKEN_B", "")))
        passed = len(results) == 62 and all(row["result"] == "pass" for row in results)
        report = {"scope": "read_only_first_page_and_known_ids", "authorization_certified": False,
                  "read_probes_passed": passed, "mutation_tests_executed": False, "checks": results}
        with open(args.output, "w", encoding="utf-8") as stream:
            json.dump(report, stream, ensure_ascii=False, indent=2)
        print("Read-only probes passed" if passed else "Failed or unverified probes; inspect the sanitized report")
        return 0 if passed else 1
    except (ValueError, OSError):
        print("Cannot run: check local fixtures and two environment-held sessions", file=sys.stderr)
        return 2


if __name__ == "__main__":
    sys.exit(main())