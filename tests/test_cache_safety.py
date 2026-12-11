import asyncio
import os
import time
import unittest
from unittest.mock import patch
from fastapi.testclient import TestClient

import main


class CacheSafetyAndWarmupTestCase(unittest.TestCase):
    def setUp(self):
        self._orig_key = main.tmdb_client.api_key
        self._orig_cache = dict(main.tmdb_client.cache)

    def tearDown(self):
        main.tmdb_client.api_key = self._orig_key
        main.tmdb_client.cache.clear()
        main.tmdb_client.cache.update(self._orig_cache)

    def test_01_html_not_cached_indefinitely_and_hashed_assets_immutable(self):
        client = TestClient(main.app)

        home_res = client.get("/")
        self.assertEqual(home_res.status_code, 200)
        self.assertEqual(home_res.headers.get("cache-control"), "no-cache")

        spa_res = client.get("/some/unknown/spa/route")
        self.assertEqual(spa_res.status_code, 200)
        self.assertEqual(spa_res.headers.get("cache-control"), "no-cache")

        assets_dir = os.path.join(os.path.dirname(main.__file__), "frontend", "dist", "assets")
        hashed_js = next((f for f in os.listdir(assets_dir) if f.startswith("index-") and f.endswith(".js")), None)
        self.assertIsNotNone(hashed_js)
        asset_res = client.get(f"/assets/{hashed_js}")
        self.assertEqual(asset_res.status_code, 200)
        self.assertEqual(asset_res.headers.get("cache-control"), "public, max-age=31536000, immutable")

        self.assertIsNone(main._HASHED_ASSET_RE.match("/assets/logo.svg"))
        self.assertIsNotNone(main._HASHED_ASSET_RE.match(f"/assets/{hashed_js}"))

    def test_02_config_and_health_endpoints_no_store(self):
        client = TestClient(main.app)

        health = client.get("/api/health")
        self.assertEqual(health.status_code, 200)
        self.assertEqual(health.headers.get("cache-control"), "no-store")

        diag = client.get("/api/diagnostics/tmdb")
        self.assertEqual(diag.status_code, 200)
        self.assertEqual(diag.headers.get("cache-control"), "no-store")

    def test_03_fallback_responses_use_no_store_and_key_change_clears_cache(self):
        client = TestClient(main.app)

        main.tmdb_client.set_api_key("test_key_a_123456")
        main.tmdb_client.cache["dummy_entry"] = {"timestamp": time.time(), "data": {"ok": True}}
        self.assertIn("dummy_entry", main.tmdb_client.cache)

        # Simulate unconfigured state so /api/tmdb/trending serves fallback_catalog
        main.tmdb_client.set_api_key("")
        self.assertEqual(len(main.tmdb_client.cache), 0)

        fallback_res = client.get("/api/tmdb/trending")
        self.assertEqual(fallback_res.status_code, 200)
        self.assertTrue(fallback_res.json().get("is_fallback"))
        self.assertEqual(fallback_res.headers.get("cache-control"), "no-store")

        rec_res = client.get("/api/recommend/movie?title=Toy%20Story&top_n=3")
        self.assertEqual(rec_res.status_code, 200)
        self.assertEqual(rec_res.headers.get("cache-control"), "no-store")

    def test_04_concurrent_inflight_dedup_and_nonblocking_warmup(self):
        call_count = 0

        def fake_sync_request(endpoint, params=None, api_key=None):
            nonlocal call_count
            call_count += 1
            time.sleep(0.05)
            return {"results": [{"id": 1, "poster_path": "/test.jpg"}], "page": 1, "total_pages": 1}

        main.tmdb_client.set_api_key("test_key_warmup_12345")

        async def run_concurrent():
            return await asyncio.gather(
                main.tmdb_client.get_trending("all", "day", 1),
                main.tmdb_client.get_trending("all", "day", 1),
                main.tmdb_client.get_trending("all", "day", 1),
            )

        with patch.object(main.tmdb_client, "_sync_request", side_effect=fake_sync_request):
            results = asyncio.run(run_concurrent())

        self.assertEqual(call_count, 1)
        self.assertEqual(len(results), 3)
        self.assertEqual(len(results[0]["results"]), 1)

    def test_05_warmup_failure_never_blocks_or_crashes_lifespan(self):
        main.tmdb_client.set_api_key("test_key_fail_123456")

        def broken_sync_request(*_args, **_kwargs):
            time.sleep(0.05)
            raise RuntimeError("Simulated upstream outage")

        with patch.object(main.tmdb_client, "_sync_request", side_effect=broken_sync_request):
            t0 = time.perf_counter()
            with TestClient(main.app) as client:
                elapsed_ms = (time.perf_counter() - t0) * 1000
                res = client.get("/api/health")
                self.assertEqual(res.status_code, 200)
                self.assertEqual(res.json()["status"], "healthy")
                # Lifespan must yield immediately without waiting for background network calls
                self.assertLess(elapsed_ms, 500)


if __name__ == "__main__":
    unittest.main()
