import os
import sys
import unittest
from copy import deepcopy
from datetime import datetime, timedelta
from unittest.mock import patch
from bson import ObjectId
from fastapi.testclient import TestClient

# Ensure backend root is on sys.path
BACKEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

from app.main import app  # noqa: E402
from app.api import requests as requests_api  # noqa: E402
from app.middleware import auth as auth_mw  # noqa: E402


class _FakeInsertResult:
    def __init__(self, inserted_id):
        self.inserted_id = inserted_id


class _FakeUpdateResult:
    def __init__(self, matched_count):
        self.matched_count = matched_count


class _FakeCursor:
    def __init__(self, docs, projection=None):
        self._docs = list(docs)
        self._projection = projection

    def sort(self, field, direction):
        reverse = direction == -1
        self._docs.sort(key=lambda d: d.get(field) or datetime.min, reverse=reverse)
        return self

    def limit(self, n):
        self._docs = self._docs[:n]
        return self

    def __aiter__(self):
        self._idx = 0
        return self

    async def __anext__(self):
        if self._idx >= len(self._docs):
            raise StopAsyncIteration
        doc = deepcopy(self._docs[self._idx])
        self._idx += 1
        return _apply_projection(doc, self._projection)


def _apply_projection(doc, projection):
    if not projection:
        return doc
    include_keys = {k for k, v in projection.items() if v == 1}
    exclude_keys = {k for k, v in projection.items() if v == 0}
    if include_keys:
        out = {"_id": doc["_id"]}
        for k in include_keys:
            if k in doc:
                out[k] = doc[k]
        return out
    if exclude_keys:
        return {k: v for k, v in doc.items() if k not in exclude_keys}
    return doc


def _matches(doc, query):
    for k, v in query.items():
        val = doc.get(k)
        if isinstance(v, dict):
            if "$in" in v and val not in v["$in"]:
                return False
            if "$ne" in v and val == v["$ne"]:
                return False
            if "$exists" in v:
                exists = k in doc and doc[k] is not None
                if bool(v["$exists"]) != exists:
                    return False
        else:
            if val != v:
                return False
    return True


class _FakeCollection:
    def __init__(self, docs=None):
        self.docs = docs if docs is not None else []

    async def find_one(self, query, projection=None):
        for d in self.docs:
            if _matches(d, query):
                return _apply_projection(deepcopy(d), projection)
        return None

    def find(self, query=None, projection=None):
        q = query or {}
        matched = [d for d in self.docs if _matches(d, q)]
        return _FakeCursor(matched, projection)

    async def insert_one(self, doc):
        new_doc = deepcopy(doc)
        if "_id" not in new_doc:
            new_doc["_id"] = ObjectId()
        self.docs.append(new_doc)
        return _FakeInsertResult(new_doc["_id"])

    async def update_one(self, query, update):
        for d in self.docs:
            if _matches(d, query):
                if "$set" in update:
                    for k, v in update["$set"].items():
                        d[k] = deepcopy(v)
                if "$push" in update:
                    for k, v in update["$push"].items():
                        arr = d.setdefault(k, [])
                        if isinstance(v, dict) and "$each" in v:
                            for item in v["$each"]:
                                arr.insert(0, deepcopy(item))
                        else:
                            arr.append(deepcopy(v))
                return _FakeUpdateResult(1)
        return _FakeUpdateResult(0)

    async def count_documents(self, query):
        return sum(1 for d in self.docs if _matches(d, query))


class _FakeDB:
    def __init__(self):
        self.users = _FakeCollection()
        self.requests = _FakeCollection()
        self.notifications = _FakeCollection()


class JeevDharaSecurityTests(unittest.TestCase):
    def setUp(self):
        self.db = _FakeDB()
        requests_api._match_rate_buckets.clear()

        self.donor_id = ObjectId()
        self.other_donor_id = ObjectId()
        self.hospital_id = ObjectId()
        self.bloodbank_id = ObjectId()
        self.admin_id = ObjectId()

        self.db.users.docs = [
            {
                "_id": self.donor_id,
                "firebaseUid": "uid_donor_1",
                "email": "donor1@test.local",
                "role": "donor",
                "name": "Ravi Kumar",
                "phone": "9876543210",
                "location": "Adyar, Chennai",
                "coordinates": {"lat": 13.0067, "lng": 80.2572},
                "bloodGroup": "O+",
                "isAvailable": True,
                "consentToContact": True,
                "dob": "1995-05-10",
                "weight": 72,
                "hemoglobin": 14.5,
                "majorMedicalConditions": ["None"],
                "currentMedications": "None",
                "pregnancyStatus": "Not Applicable",
                "preliminaryStatus": "Eligible",
            },
            {
                "_id": self.other_donor_id,
                "firebaseUid": "uid_donor_no_consent",
                "email": "donor2@test.local",
                "role": "donor",
                "name": "Priya Nair",
                "phone": "9876543211",
                "location": "Velachery, Chennai",
                "coordinates": {"lat": 12.9815, "lng": 80.2180},
                "bloodGroup": "O+",
                "isAvailable": True,
                "consentToContact": False,
                "preliminaryStatus": "Eligible",
            },
            {
                "_id": self.hospital_id,
                "firebaseUid": "uid_hospital_1",
                "email": "hosp@test.local",
                "role": "hospital",
                "name": "City Care Hospital",
                "hospitalName": "City Care Hospital",
                "phone": "9876543212",
                "location": "Chennai",
                "coordinates": {"lat": 13.05, "lng": 80.25},
                "isVerified": True,
            },
            {
                "_id": self.bloodbank_id,
                "firebaseUid": "uid_bloodbank_1",
                "email": "bb@test.local",
                "role": "bloodbank",
                "name": "Metro Blood Centre",
                "bloodBankName": "Metro Blood Centre",
                "phone": "9876543213",
                "location": "Chennai",
                "coordinates": {"lat": 13.06, "lng": 80.24},
                "isVerified": True,
            },
            {
                "_id": self.admin_id,
                "firebaseUid": "uid_admin_1",
                "email": "admin@test.local",
                "role": "admin",
                "name": "System Admin",
                "phone": "9876543214",
                "location": "Chennai",
            },
        ]

        self.patchers = [
            patch("app.api.auth.get_database", return_value=self.db),
            patch("app.api.donors.get_database", return_value=self.db),
            patch("app.api.requests.get_database", return_value=self.db),
            patch("app.api.admin.get_database", return_value=self.db),
            patch("app.middleware.auth.get_database", return_value=self.db),
            patch("app.api.auth.geocode_address", return_value={"lat": 13.05, "lng": 80.25}),
            patch("app.api.requests.geocode_address", return_value={"lat": 13.05, "lng": 80.25}),
            patch("app.services.notification_service.get_database", return_value=self.db),
        ]
        for p in self.patchers:
            p.start()

        self.client = TestClient(app)

    def tearDown(self):
        for p in self.patchers:
            p.stop()

    def _auth_header(self, token: str):
        return {"Authorization": f"Bearer {token}"}

    def _mock_token_map(self, token: str):
        mapping = {
            "tok_donor_1_valid_token_string": {"uid": "uid_donor_1"},
            "tok_new_user_valid_token_string": {"uid": "uid_new_user"},
            "tok_hospital_1_valid_token_str": {"uid": "uid_hospital_1"},
            "tok_bloodbank_1_valid_token_s": {"uid": "uid_bloodbank_1"},
            "tok_admin_1_valid_token_string": {"uid": "uid_admin_1"},
        }
        if token in mapping:
            return mapping[token]
        raise ValueError("Invalid or expired token")

    # ── A. REGISTRATION TESTS ──
    def test_registration_security_and_roles(self):
        with patch.object(auth_mw, "_verify_token_sync", side_effect=self._mock_token_map):
            # 1. Admin registration rejected
            res_admin = self.client.post(
                "/api/auth/register",
                headers=self._auth_header("tok_new_user_valid_token_string"),
                json={
                    "firebaseUid": "uid_new_user",
                    "email": "attacker@example.com",
                    "role": "admin",
                    "name": "Attacker",
                    "phone": "9876543219",
                    "location": "Chennai",
                },
            )
            self.assertEqual(res_admin.status_code, 422)

            # 2. Unexpected privilege field rejected
            res_extra = self.client.post(
                "/api/auth/register",
                headers=self._auth_header("tok_new_user_valid_token_string"),
                json={
                    "firebaseUid": "uid_new_user",
                    "email": "donor_new@example.com",
                    "role": "donor",
                    "name": "Test Donor",
                    "phone": "9876543219",
                    "location": "Chennai",
                    "isAdmin": True,
                },
            )
            self.assertEqual(res_extra.status_code, 422)

            # 3. Valid donor registration succeeds
            res_donor = self.client.post(
                "/api/auth/register",
                headers=self._auth_header("tok_new_user_valid_token_string"),
                json={
                    "firebaseUid": "uid_new_user",
                    "email": "donor_new@example.com",
                    "role": "donor",
                    "name": "Test Donor",
                    "phone": "9876543219",
                    "location": "Chennai",
                    "bloodGroup": "A+",
                },
            )
            self.assertEqual(res_donor.status_code, 200)
            self.assertTrue(res_donor.json()["success"])

    # ── B. PROFILE UPDATE & MASS ASSIGNMENT TESTS ──
    def test_profile_update_prevents_role_escalation(self):
        with patch.object(auth_mw, "_verify_token_sync", side_effect=self._mock_token_map):
            # Normal update succeeds
            res_ok = self.client.put(
                "/api/auth/profile",
                headers=self._auth_header("tok_donor_1_valid_token_string"),
                json={"name": "Ravi K", "weight": 74},
            )
            self.assertEqual(res_ok.status_code, 200)
            self.assertEqual(res_ok.json()["user"]["role"], "donor")

            # Role escalation fails (422)
            for target_role in ["admin", "hospital", "bloodbank"]:
                res_esc = self.client.put(
                    "/api/auth/profile",
                    headers=self._auth_header("tok_donor_1_valid_token_string"),
                    json={"role": target_role},
                )
                self.assertEqual(res_esc.status_code, 422)

            # Privilege fields rejected (422)
            res_priv = self.client.put(
                "/api/auth/profile",
                headers=self._auth_header("tok_donor_1_valid_token_string"),
                json={"preliminaryStatus": "Eligible", "isVerified": True},
            )
            self.assertEqual(res_priv.status_code, 422)

    # ── C. DONOR PRIVACY & RATE LIMIT TESTS ──
    def test_donor_privacy_and_match_protection(self):
        # Unauthenticated match rejected
        res_unauth = self.client.post(
            "/api/requests/match",
            json={"bloodGroup": "O+", "hospitalAddress": "Chennai"},
        )
        self.assertEqual(res_unauth.status_code, 401)

        with patch.object(auth_mw, "_verify_token_sync", side_effect=self._mock_token_map):
            res_match = self.client.post(
                "/api/requests/match",
                headers=self._auth_header("tok_hospital_1_valid_token_str"),
                json={"bloodGroup": "O+", "hospitalAddress": "Chennai"},
            )
            self.assertEqual(res_match.status_code, 200)
            donors = res_match.json()["matchedDonors"]
            # Only consenting donor1 should appear; donor2 has consentToContact=False
            self.assertEqual(len(donors), 1)
            d = donors[0]
            self.assertEqual(d["maskedName"], "R*** K***")
            for forbidden_key in [
                "firebaseUid", "email", "phone", "coordinates", "dob",
                "weight", "hemoglobin", "majorMedicalConditions", "currentMedications",
                "pregnancyStatus",
            ]:
                self.assertNotIn(forbidden_key, d)

        # Public /api/donors/live masks names and jitters coordinates
        res_live = self.client.get("/api/donors/live")
        self.assertEqual(res_live.status_code, 200)
        live_donors = res_live.json()["donors"]
        self.assertEqual(len(live_donors), 2)
        for ld in live_donors:
            self.assertIn("***", ld["name"])
            self.assertNotIn("phone", ld)
            self.assertNotIn("email", ld)
            self.assertNotIn("firebaseUid", ld)

    def test_match_rate_limiting(self):
        with patch.object(auth_mw, "_verify_token_sync", side_effect=self._mock_token_map):
            for _ in range(15):
                r = self.client.post(
                    "/api/requests/match",
                    headers=self._auth_header("tok_donor_1_valid_token_string"),
                    json={"bloodGroup": "O+", "hospitalAddress": "Chennai"},
                )
                self.assertEqual(r.status_code, 200)
            r_blocked = self.client.post(
                "/api/requests/match",
                headers=self._auth_header("tok_donor_1_valid_token_string"),
                json={"bloodGroup": "O+", "hospitalAddress": "Chennai"},
            )
            self.assertEqual(r_blocked.status_code, 429)

    # ── D. CORS TESTS ──
    def test_cors_allowlist(self):
        r_ok = self.client.options(
            "/api/health",
            headers={
                "Origin": "http://localhost:5173",
                "Access-Control-Request-Method": "GET",
            },
        )
        self.assertEqual(r_ok.headers.get("access-control-allow-origin"), "http://localhost:5173")

        r_bad = self.client.options(
            "/api/health",
            headers={
                "Origin": "https://evil.example.com",
                "Access-Control-Request-Method": "GET",
            },
        )
        self.assertIsNone(r_bad.headers.get("access-control-allow-origin"))

    # ── E. FIREBASE TOKEN & PRODUCTION FAIL-CLOSED TESTS ──
    def test_firebase_auth_and_production_fail_closed(self):
        # Missing token -> 401
        self.assertEqual(self.client.get("/api/auth/profile").status_code, 401)
        # Invalid token -> 401
        self.assertEqual(
            self.client.get("/api/auth/profile", headers=self._auth_header("bad")).status_code,
            401,
        )
        # Production mode without Admin SDK -> 503 fail closed
        with patch.dict(os.environ, {"ENVIRONMENT": "production"}):
            with patch("app.middleware.auth.firebase_admin._apps", {}):
                res = self.client.get(
                    "/api/auth/profile",
                    headers=self._auth_header("tok_donor_1_valid_token_string"),
                )
                self.assertEqual(res.status_code, 503)

    # ── F. AUTHORISATION TESTS ──
    def test_role_based_authorisation(self):
        with patch.object(auth_mw, "_verify_token_sync", side_effect=self._mock_token_map):
            # Donor, Hospital, Bloodbank cannot access admin endpoints
            for tok in [
                "tok_donor_1_valid_token_string",
                "tok_hospital_1_valid_token_str",
                "tok_bloodbank_1_valid_token_s",
            ]:
                self.assertEqual(
                    self.client.get("/api/admin/summary", headers=self._auth_header(tok)).status_code,
                    403,
                )

            # Donor cannot modify bloodbank inventory
            self.assertEqual(
                self.client.put(
                    "/api/auth/bloodbank-inventory",
                    headers=self._auth_header("tok_donor_1_valid_token_string"),
                    json={"availableUnits": {"O+": 5}},
                ).status_code,
                403,
            )

            # Bloodbank can update inventory
            self.assertEqual(
                self.client.put(
                    "/api/auth/bloodbank-inventory",
                    headers=self._auth_header("tok_bloodbank_1_valid_token_s"),
                    json={"availableUnits": {"O+": 12}},
                ).status_code,
                200,
            )

            # Admin can access admin summary & update user role
            self.assertEqual(
                self.client.get(
                    "/api/admin/summary",
                    headers=self._auth_header("tok_admin_1_valid_token_string"),
                ).status_code,
                200,
            )
            self.assertEqual(
                self.client.patch(
                    f"/api/admin/users/{self.donor_id}/role",
                    headers=self._auth_header("tok_admin_1_valid_token_string"),
                    json={"role": "hospital"},
                ).status_code,
                200,
            )

    # ── G. DONOR EMERGENCY RESPONSE WORKFLOW TESTS ──
    def test_donor_emergency_response_workflow(self):
        with patch.object(auth_mw, "_verify_token_sync", side_effect=self._mock_token_map):
            # 1. Hospital creates an emergency O+ blood request
            res_create = self.client.post(
                "/api/requests/create",
                headers=self._auth_header("tok_hospital_1_valid_token_str"),
                json={
                    "patientName": "Ward 4 Patient",
                    "bloodGroup": "O+",
                    "unitsRequired": 2,
                    "hospitalAddress": "Chennai",
                    "urgency": "Critical",
                },
            )
            self.assertEqual(res_create.status_code, 200)
            req_id = res_create.json()["requestId"]

            # 2. Donor receives the pending notification
            res_notifs = self.client.get(
                "/api/requests/donor-notifications",
                headers=self._auth_header("tok_donor_1_valid_token_string"),
            )
            self.assertEqual(res_notifs.status_code, 200)
            notifs = res_notifs.json()["notifications"]
            self.assertEqual(len(notifs), 1)
            notif_id = notifs[0]["_id"]
            self.assertEqual(notifs[0]["responseStatus"], "pending")

            # 3. Unauthenticated response is rejected (401)
            self.assertEqual(
                self.client.post(
                    "/api/requests/respond-notification",
                    json={"requestId": notif_id, "action": "accept"},
                ).status_code,
                401,
            )

            # 4. Another user cannot respond on behalf of donor1 (403)
            self.assertEqual(
                self.client.post(
                    "/api/requests/respond-notification",
                    headers=self._auth_header("tok_bloodbank_1_valid_token_s"),
                    json={"requestId": notif_id, "action": "accept"},
                ).status_code,
                403,
            )

            # 5. Donor1 accepts the request (200) and parent request remains pending
            res_accept = self.client.post(
                "/api/requests/respond-notification",
                headers=self._auth_header("tok_donor_1_valid_token_string"),
                json={"requestId": notif_id, "action": "accept"},
            )
            self.assertEqual(res_accept.status_code, 200)
            self.assertEqual(res_accept.json()["responseStatus"], "accepted")

            # 6. Duplicate response is rejected (409)
            res_dup = self.client.post(
                "/api/requests/respond-notification",
                headers=self._auth_header("tok_donor_1_valid_token_string"),
                json={"requestId": notif_id, "action": "decline"},
            )
            self.assertEqual(res_dup.status_code, 409)

            # 7. Requester sees updated response counts & parent request stays pending
            res_my = self.client.get(
                "/api/requests/my-requests",
                headers=self._auth_header("tok_hospital_1_valid_token_str"),
            )
            self.assertEqual(res_my.status_code, 200)
            my_req = res_my.json()["requests"][0]
            self.assertEqual(my_req["status"], "pending")
            self.assertNotIn("responseAudit", my_req)
            self.assertEqual(my_req["responseSummary"]["accepted"], 1)
            self.assertEqual(my_req["responseSummary"]["declined"], 0)

            # 8. Expired request cannot receive new responses (400)
            expired_req_id = ObjectId()
            expired_notif_id = ObjectId()
            self.db.requests.docs.append({
                "_id": expired_req_id,
                "requesterId": str(self.hospital_id),
                "patientName": "Old Request",
                "bloodGroup": "O+",
                "unitsRequired": 1,
                "hospitalAddress": "Chennai",
                "urgency": "Urgent",
                "status": "pending",
                "createdAt": datetime.utcnow() - timedelta(hours=30),
            })
            self.db.notifications.docs.append({
                "_id": expired_notif_id,
                "userId": str(self.donor_id),
                "requestId": str(expired_req_id),
                "type": "emergency_request",
                "title": "Old Alert",
                "message": "Expired",
                "responseStatus": "pending",
                "createdAt": datetime.utcnow() - timedelta(hours=30),
            })
            res_exp = self.client.post(
                "/api/requests/respond-notification",
                headers=self._auth_header("tok_donor_1_valid_token_string"),
                json={"requestId": str(expired_notif_id), "action": "decline"},
            )
            self.assertEqual(res_exp.status_code, 400)

    # ── H. TWO-WAY CONTACT SHARING SECURITY TESTS ──
    def test_two_way_contact_sharing_authorization(self):
        with patch.object(auth_mw, "_verify_token_sync", side_effect=self._mock_token_map):
            # Create request as hospital
            res_create = self.client.post(
                "/api/requests/create",
                headers=self._auth_header("tok_hospital_1_valid_token_str"),
                json={
                    "patientName": "ICU Patient",
                    "bloodGroup": "O+",
                    "unitsRequired": 1,
                    "hospitalAddress": "Chennai",
                    "urgency": "Critical",
                },
            )
            req_id = res_create.json()["requestId"]

            # 1. Before acceptance, donor gets 403 on shared-contacts
            self.assertEqual(
                self.client.get(
                    f"/api/requests/{req_id}/shared-contacts",
                    headers=self._auth_header("tok_donor_1_valid_token_string"),
                ).status_code,
                403,
            )

            # 2. Unrelated user (bloodbank) gets 403
            self.assertEqual(
                self.client.get(
                    f"/api/requests/{req_id}/shared-contacts",
                    headers=self._auth_header("tok_bloodbank_1_valid_token_s"),
                ).status_code,
                403,
            )

            # 3. Donor1 accepts request
            notifs = self.client.get(
                "/api/requests/donor-notifications",
                headers=self._auth_header("tok_donor_1_valid_token_string"),
            ).json()["notifications"]
            notif_id = notifs[0]["_id"]

            self.assertEqual(
                self.client.post(
                    "/api/requests/respond-notification",
                    headers=self._auth_header("tok_donor_1_valid_token_string"),
                    json={
                        "requestId": notif_id,
                        "action": "accept",
                        "consentToShareContact": True,
                    },
                ).status_code,
                200,
            )

            # 4. After acceptance, donor sees requesterContact
            res_donor_view = self.client.get(
                f"/api/requests/{req_id}/shared-contacts",
                headers=self._auth_header("tok_donor_1_valid_token_string"),
            )
            self.assertEqual(res_donor_view.status_code, 200)
            dv = res_donor_view.json()
            self.assertEqual(dv["viewerRole"], "donor")
            self.assertEqual(dv["requesterContact"]["phone"], "9876543212")

            # 5. After acceptance, requester sees acceptedDonors (no medical fields / email / uid)
            res_req_view = self.client.get(
                f"/api/requests/{req_id}/shared-contacts",
                headers=self._auth_header("tok_hospital_1_valid_token_str"),
            )
            self.assertEqual(res_req_view.status_code, 200)
            rv = res_req_view.json()
            self.assertEqual(rv["viewerRole"], "requester")
            self.assertEqual(len(rv["acceptedDonors"]), 1)
            self.assertEqual(rv["acceptedDonors"][0]["phone"], "9876543210")
            self.assertNotIn("email", rv["acceptedDonors"][0])
            self.assertNotIn("firebaseUid", rv["acceptedDonors"][0])

            # 6. Cancelled request blocks shared-contacts (403)
            self.db.requests.docs[0]["status"] = "cancelled"
            self.assertEqual(
                self.client.get(
                    f"/api/requests/{req_id}/shared-contacts",
                    headers=self._auth_header("tok_donor_1_valid_token_string"),
                ).status_code,
                403,
            )

    # ── I. RENDER DEPLOYMENT & HEALTHZ TESTS ──
    def test_api_health_get_and_head(self):
        with patch("app.main.ping_database", return_value=(True, None)):
            res_get = self.client.get("/api/health")
            self.assertEqual(res_get.status_code, 200)
            body = res_get.json()
            self.assertEqual(body["status"], "healthy")
            self.assertEqual(body["service"], "JeevDhara Backend")
            self.assertEqual(body["database"], "connected")
            self.assertIn("auth", body)

            res_head = self.client.head("/api/health")
            self.assertEqual(res_head.status_code, 200)
            self.assertEqual(res_head.content, b"")

    def test_healthz_and_production_db_guard(self):
        with patch("app.main.ping_database", return_value=(True, None)):
            res_ok = self.client.get("/healthz")
            self.assertEqual(res_ok.status_code, 200)
            self.assertEqual(res_ok.json(), {"status": "ok", "database": "connected"})

        with patch("app.main.ping_database", return_value=(False, "timeout")):
            res_deg = self.client.get("/healthz")
            self.assertEqual(res_deg.status_code, 503)
            self.assertEqual(res_deg.json(), {"status": "degraded", "database": "disconnected"})

        from app.config import database as db_cfg
        with patch.object(db_cfg, "db", None), patch.dict(
            os.environ, {"ENVIRONMENT": "production"}, clear=False
        ):
            env_backup_url = os.environ.pop("MONGODB_URL", None)
            env_backup_uri = os.environ.pop("MONGODB_URI", None)
            try:
                with self.assertRaises(RuntimeError):
                    db_cfg.get_database()
            finally:
                if env_backup_url is not None:
                    os.environ["MONGODB_URL"] = env_backup_url
                if env_backup_uri is not None:
                    os.environ["MONGODB_URI"] = env_backup_uri


if __name__ == "__main__":
    unittest.main(verbosity=2)
