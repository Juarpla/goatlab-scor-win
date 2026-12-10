import base64
import io
import json
import os
import sys
import tempfile
import unittest
import urllib.error
from pathlib import Path
from unittest.mock import patch
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'actions/3-media-creation'))
from agnes import ImagePool, retry_seconds
from fake_agnes_state import FakeAgnesState


class AgnesTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.now = 1000
        self.path = Path(self.temp.name) / 'agnes.sqlite'
        self.state = FakeAgnesState(lambda: self.now)
        self.pool = ImagePool(self.path, clock=lambda: self.now, sleep=self.sleep, state=self.state)
        self.addCleanup(self.pool.db.close)
        self.env = patch.dict(os.environ, {'AGNES_API_KEY': 'test', 'AGNES_IMAGE_MODEL': 'agnes-image-2.5-flash', 'AGNES_TIMEOUT_SECONDS': '300'})
        self.env.start()
        self.addCleanup(self.env.stop)

    def sleep(self, seconds):
        self.now += seconds

    def result(self):
        return {'data': [{'b64_json': base64.b64encode(b'\x89PNGtest').decode()}]}

    def test_rate_limit_shared_across_pools(self):
        other = ImagePool(self.path, clock=lambda: self.now, sleep=self.sleep, state=self.state)
        self.addCleanup(other.db.close)
        for _ in range(80): self.pool.take_slot()
        other.take_slot()
        self.assertGreaterEqual(self.now, 1060)

    @patch('agnes.subprocess.check_output', return_value=b'{"streams":[{"width":1472,"height":2624}]}')
    def test_image_request_observation_has_http_without_recording_binary_and_never_reposts(self, _probe):
        import contextlib
        from common import request_json
        observations, requests = [], []
        def fail_persistence(attempt, record):
            observations.append(record)
            raise ValueError('R2 unavailable')
        self.state.diagnostic = fail_persistence
        @contextlib.contextmanager
        def response(request, **kwargs):
            requests.append(request)
            value = io.BytesIO(json.dumps(self.result()).encode())
            value.status, value.headers = 200, {'X-Request-ID': 'req-image'}
            yield value
        logs = io.StringIO()
        with patch('common.urllib.request.urlopen', response), contextlib.redirect_stderr(logs):
            self.pool.generate('match', 0, 'prompt', Path(self.temp.name) / 'images', request_json)
        self.assertEqual(len(requests), 1)
        self.assertEqual(observations[0]['httpStatus'], 200)
        self.assertEqual(observations[0]['method'], 'POST')
        self.assertNotIn(self.result()['data'][0]['b64_json'], logs.getvalue())
        self.assertIn('no se pudo guardar diagnóstico', logs.getvalue())
        self.pool.generate('match', 0, 'prompt', Path(self.temp.name) / 'images', lambda *a, **kw: self.fail('duplicate POST'))

    @patch('agnes.subprocess.check_output', return_value=b'{"streams":[{"width":1472,"height":2624}]}')
    def test_generation_uses_2k_timeout_and_cache(self, _probe):
        calls = []
        def call(url, body, headers, timeout):
            calls.append((body, timeout))
            return self.result()
        out = Path(self.temp.name) / 'images'
        first = self.pool.generate('match', 0, 'prompt', out, call)
        self.assertEqual(self.pool.generate('match', 0, 'prompt', out, lambda *_: self.fail('cached')), first)
        self.assertEqual(calls[0][0]['size'], '2K')
        self.assertEqual(calls[0][0]['ratio'], '9:16')
        self.assertEqual(calls[0][1], 300)
        self.assertEqual(first['width'], 1472)
        self.pool.generate('match', 11, 'last image', out, call)
        with self.assertRaisesRegex(ValueError, 'máximo 12 imágenes por encuentro'):
            self.pool.generate('match', 12, 'out of bounds', out, call)
        self.assertEqual(len(calls), 2)

    def test_timeout_is_not_repeated_after_restart(self):
        def timeout(*_, **__): raise TimeoutError()
        with self.assertRaisesRegex(ValueError, 'incierto'):
            self.pool.generate('match', 0, 'prompt', Path(self.temp.name) / 'images', timeout)
        restored = ImagePool(self.path, clock=lambda: self.now, sleep=self.sleep, state=self.state)
        self.addCleanup(restored.db.close)
        with self.assertRaisesRegex(ValueError, 'incierto'):
            restored.generate('match', 0, 'prompt', Path(self.temp.name) / 'images', lambda *_: self.fail('must not regenerate'))

    @patch('agnes.subprocess.check_output', return_value=b'{"streams":[{"width":1472,"height":2624}]}')
    def test_completed_image_missing_after_restart_is_not_regenerated(self, _probe):
        out = Path(self.temp.name) / 'images'
        saved = self.pool.generate('match', 0, 'prompt', out, lambda *a, **kw: self.result())
        Path(saved['path']).unlink()
        restored = ImagePool(Path(self.temp.name) / 'fresh.sqlite', clock=lambda: self.now, state=self.state)
        self.addCleanup(restored.db.close)
        with self.assertRaisesRegex(ValueError, 'imagen completada ausente; sin evidencia local compatible'):
            restored.generate('match', 0, 'prompt', out, lambda *a, **kw: self.fail('no duplicate POST'))
        with self.assertRaisesRegex(ValueError, 'imagen completada ausente; sin evidencia local compatible'):
            self.pool.generate('match', 0, 'prompt', out, lambda *a, **kw: self.fail('no duplicate POST'))
        self.assertEqual(self.state.quota['1970-01-01']['images'], 1)

    def test_saved_response_recovers_after_probe_failure_and_sqlite_loss(self):
        out = Path(self.temp.name) / 'images'
        calls = []
        def call(*_, **__):
            calls.append(1)
            return self.result()
        with patch('agnes.subprocess.check_output', side_effect=OSError('probe unavailable')):
            with self.assertRaisesRegex(ValueError, 'recuperación local'):
                self.pool.generate('match', 0, 'prompt', out, call)
        self.state.slots[('match', 'image', 0)]['model'] = 'agnes-image-2.5-flash'
        restored = ImagePool(Path(self.temp.name) / 'fresh.sqlite', clock=lambda: self.now, state=self.state)
        self.addCleanup(restored.db.close)
        with patch('agnes.subprocess.check_output', return_value=b'{"streams":[{"width":1472,"height":2624}]}'):
            saved = restored.generate('match', 0, 'prompt', out, lambda *a, **kw: self.fail('no second POST'))
        self.assertEqual(len(calls), 1)
        self.assertEqual(saved['prompt'], 'prompt')
        self.assertFalse((out / '0.response.json').exists())
        self.assertEqual(self.state.quota['1970-01-01']['images'], 1)
        self.assertEqual(restored.db.execute('SELECT status FROM images').fetchone()[0], 'done')

    def test_saved_response_with_changed_identity_blocks_recovery_and_post(self):
        out = Path(self.temp.name) / 'images'
        with patch('agnes.subprocess.check_output', side_effect=OSError('probe unavailable')):
            with self.assertRaises(ValueError):
                self.pool.generate('match', 0, 'prompt', out, lambda *a, **kw: self.result())
        self.state.slots[('match', 'image', 0)]['model'] = 'agnes-image-2.5-flash'
        with self.assertRaisesRegex(ValueError, 'incompatible'):
            self.pool.generate('match', 0, 'different prompt', out, lambda *a, **kw: self.fail('no POST'))
        self.assertTrue((out / '0.response.json').exists())

    def test_two_429_stop_generation_and_keep_shared_cooldown(self):
        calls = []
        def limited(*_, **__):
            calls.append(self.now)
            raise urllib.error.HTTPError('https://test', 429, 'limited', {'Retry-After': '60'}, io.BytesIO())
        with self.assertRaisesRegex(ValueError, '429'):
            self.pool.generate('match', 0, 'prompt', Path(self.temp.name) / 'images', limited)
        self.assertEqual(len(calls), 2)
        self.assertGreaterEqual(calls[1] - calls[0], 60)
        with self.assertRaisesRegex(ValueError, 'pausado'):
            self.pool.generate('other', 0, 'prompt', Path(self.temp.name) / 'images', limited)
        self.assertEqual(retry_seconds(None), 60)

    @patch('agnes.subprocess.check_output', return_value=b'{"streams":[{"width":1472,"height":2624}]}')
    def test_four_shared_slots_are_available_and_do_not_accumulate_base64(self, _probe):
        out=Path(self.temp.name)/'images'
        for slot in range(4):
            self.pool.generate('m',slot,'fictional players',out,lambda *a,**kw:self.result())
        self.assertEqual(self.pool.db.execute("SELECT COUNT(*) FROM images WHERE status='done'").fetchone()[0],4)
        self.assertFalse(list(out.glob('*.response.json')))
        self.assertEqual(self.state.quota["1970-01-01"]["images"],4)
        self.assertEqual(self.now,1000)

class ExpiryTests(unittest.TestCase):
    def test_past_match_is_closed_even_after_control_records_are_cleaned(self):
        with tempfile.TemporaryDirectory() as folder:
            pool = ImagePool(Path(folder)/'agnes.sqlite', clock=lambda: 100000)
            self.addCleanup(pool.db.close)
            pool.cleanup()
            with self.assertRaisesRegex(ValueError,'caducado'):
                pool.generate('past',0,'prompt',Path(folder)/'images',expires_at=99999)

    def test_deadline_prevents_a_new_generation_before_sending_http(self):
        with tempfile.TemporaryDirectory() as folder:
            pool=ImagePool(Path(folder)/'agnes.sqlite',clock=lambda:1000)
            self.addCleanup(pool.db.close)
            with patch.dict(os.environ,{'AGNES_API_KEY':'test'}):
                with self.assertRaisesRegex(ValueError,'presupuesto'):
                    pool.generate('m',3,'prompt',Path(folder)/'gen',call=lambda *a,**k:self.fail('no request'),attempt_deadline=1100)
