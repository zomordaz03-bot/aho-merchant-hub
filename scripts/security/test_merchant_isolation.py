import unittest
from check_merchant_isolation import BASE, NoRedirect, RESOURCES, audit, validate_config


def fixtures():
    return {owner: {field: f"{offset + index:024x}" for index, field in enumerate(("storeId", *RESOURCES))}
            for owner, offset in (("A", 100), ("B", 200))}


class MerchantIsolationTests(unittest.TestCase):
    def setUp(self):
        self.config = fixtures()
        self.calls = []

    def fetch(self, path, token=None):
        self.calls.append((path, token))
        owner = "A" if token == "session-A" else "B"
        if not token:
            return 401, None
        if path == "/store/profile":
            return 200, {"data": {"_id": self.config[owner]["storeId"]}}
        parts = path.split("/")
        resource = parts[2]
        own_id = self.config[owner][resource]
        if len(parts) == 3:
            return 200, {"data": [{"id": own_id}]}
        if parts[3] == own_id:
            return 200, {"data": {"id": own_id}}
        return 404, None

    def test_both_directions_and_anonymous_checks(self):
        results = audit(self.config, ("session-A", "session-B"), self.fetch)
        self.assertEqual(len(results), 62)
        self.assertTrue(all(row["result"] == "pass" for row in results))
        self.assertEqual(sum(token is None for _, token in self.calls), 12)

    def test_other_merchant_cannot_read_known_id(self):
        def vulnerable(path, token=None):
            status, body = self.fetch(path, token)
            if status == 404:
                return 200, {"data": {"id": path.split("/")[-1]}}
            return status, body
        results = audit(self.config, ("session-A", "session-B"), vulnerable)
        foreign = [row for row in results if row["check"] == "foreign_detail_returns_404"]
        self.assertEqual(len(foreign), 12)
        self.assertTrue(all(row["result"] == "failed_or_unverified" for row in foreign))

    def test_missing_route_is_not_proof_of_isolation(self):
        def missing(path, token=None):
            return self.fetch(path, token) if path == "/store/profile" else (404, None)
        results = audit(self.config, ("session-A", "session-B"), missing)
        self.assertFalse(any(row["result"] == "pass" for row in results if row["resource"] != "profile"))

    def test_foreign_list_record_fails(self):
        def leaky(path, token=None):
            status, body = self.fetch(path, token)
            if path == "/store/products" and token == "session-A":
                body["data"].append({"id": self.config["B"]["products"]})
            return status, body
        results = audit(self.config, ("session-A", "session-B"), leaky)
        row = next(row for row in results if row["owner"] == "A" and row["resource"] == "products" and row["check"] == "foreign_fixture_not_in_list")
        self.assertEqual(row["result"], "failed_or_unverified")

    def test_expired_session_stops_before_resource_probes(self):
        results = audit(self.config, ("session-A", "session-B"), lambda *_: (401, None))
        self.assertEqual(len(results), 1)
        self.assertEqual(results[0]["result"], "failed_or_unverified")

    def test_distinct_merchant_required(self):
        self.config["B"]["storeId"] = self.config["A"]["storeId"]
        with self.assertRaises(ValueError):
            validate_config(self.config, ("session-A", "session-B"))

    def test_identical_sessions_rejected(self):
        with self.assertRaises(ValueError):
            validate_config(self.config, ("same", "same"))

    def test_url_injection_in_resource_id_rejected(self):
        self.config["A"]["products"] = "../../auth/logout"
        with self.assertRaises(ValueError):
            validate_config(self.config, ("session-A", "session-B"))

    def test_no_redirect_of_bearer_to_other_origin(self):
        self.assertEqual(BASE, "https://www.aho-eg.com/api")
        self.assertIsNone(NoRedirect().redirect_request(None, None, 302, "", {}, "https://other.example"))


if __name__ == "__main__":
    unittest.main()