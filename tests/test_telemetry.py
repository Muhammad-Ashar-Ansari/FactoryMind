"""Run from the repository root with python -m unittest discover -s tests."""
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase
from unittest.mock import patch
from uuid import uuid4

from fastapi import HTTPException
from backend import main as api


class Telemetry(TestCase):
    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        db = patch.object(api, "DB", Path(tmp.name) / "test.db")
        db.start()
        self.addCleanup(db.stop)
        mirror = patch.object(api.bridge, "mirror")
        self.publish = mirror.start()
        self.addCleanup(mirror.stop)
        sensor = dict(temp_c=42, vibration_mm_s=1, rpm=1400, power_kw=2)
        self.p = api.Packet(session=uuid4(), seq=1, utc_ms=1000, state="Running",
                            run_s=1, downtime_s=0, inspected=0, accepted=0,
                            rejected=0, completed_cycles=0, oee_pct=None,
                            energy_kwh=0.002, speed_pct=100, fill_ms=800,
                            cap_ms=1000, readings=[sensor] * 3)
        api.record(self.p)

    def test_retry_is_idempotent(self):
        self.assertEqual(api.record(self.p), {"saved": 1})
        self.publish.assert_called_once()
        self.assertEqual(api.analysis(self.p.session)["valid"], 1)

    def test_line_isolation(self):
        self.assertEqual(api.history("02"), [])
        self.assertEqual(api.history("01")[0]["line"], "01")
        self.reject(409, line="02", seq=2)
        self.reject(409, fill_ms=900)

    def reject(self, code, **changes):
        with self.assertRaises(HTTPException) as error:
            api.record(self.p.model_copy(update=changes))
        self.assertEqual(error.exception.status_code, code)
        self.assertEqual(api.analysis(self.p.session)["valid"], 1)

    def test_inconsistent_snapshots(self):
        self.reject(422, seq=2, utc_ms=999)
        self.reject(422, seq=2, accepted=1)
        self.reject(422, seq=2, run_s=0)
        self.reject(422, seq=2, oee_pct=101)
        self.reject(422, seq=2, speed_pct=151)

    def test_missing_sequence_detected(self):
        api.record(self.p.model_copy(update=dict(seq=3, run_s=2, utc_ms=2000)))
        self.assertEqual(api.analysis(self.p.session)["checks"]["missing"], 1)
