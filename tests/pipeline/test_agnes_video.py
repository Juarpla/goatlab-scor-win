import json
import subprocess
import contextlib
import io
import http.client
import os
import sys
import tempfile
import unittest
import urllib.error
from pathlib import Path
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).resolve().parents[2]/'actions/3-media-creation'))
from agnes_video import VideoPool, ANIMATION
from fake_agnes_state import FakeAgnesState

class VideoTests(unittest.TestCase):
    def setUp(self):
        target = patch('media_policy.CONFIG', {'mode':'freedom','matches':None,'clips':2})
        target.start(); self.addCleanup(target.stop)
        self.temp=tempfile.TemporaryDirectory();self.addCleanup(self.temp.cleanup)
        self.root=Path(self.temp.name);self.now=1000
        self.state=FakeAgnesState(lambda:self.now)
        self.pool=VideoPool(self.root/'agnes.sqlite',clock=lambda:self.now,sleep=self.sleep,state=self.state)
        self.addCleanup(self.pool.db.close)
        self.patch=patch.dict(os.environ,{'AGNES_API_KEY':'fake'});self.patch.start();self.addCleanup(self.patch.stop)
        self.prompts=[{'prompt':f'Prompt {i}'} for i in range(5)];self.images=[{'url':'https://example.org/image.jpg'}]
        self.posts=[]
    def sleep(self,seconds):self.now+=seconds

    def test_freedom_generates_six_clips_from_no_prompts_then_reuses(self):
        with patch('media_policy.CONFIG', {'mode':'freedom', 'matches':None, 'clips':6}):
            result = self.pool.bank('a-b', [], self.images, self.root, 2000, 3000, call=self.success, download=self.download)
            self.assertEqual(len(result['clips']), 6)
            self.assertEqual(len(self.posts), 6)
            reused = self.pool.bank('a-b', [], self.images, self.root, 2000, 3000, call=self.success, download=self.download)
            self.assertEqual(len(reused['clips']), 6)
            self.assertEqual(len(self.posts), 6)

    def test_recovery_only_skips_unused_slots_and_never_posts(self):
        self.state.seed('a-b', 3, prompt='Prompt 3')
        calls = []
        def call(url, body=None, **kwargs):
            calls.append((url, body))
            self.assertIsNone(body)
            return {'status': 'completed', 'url': 'https://example.org/clip.mp4'}
        result = self.bank(call, recover_only=True)
        self.assertEqual(len(result['clips']), 1)
        self.assertEqual(result['clips'][0]['file'], 'clip-3.mp4')
        self.assertEqual(len(calls), 1)
        self.assertEqual(len(self.state.slots), 1)
        self.assertEqual(result['failures'], [])

    def test_terminal_attempt_with_id_is_skipped_after_sqlite_loss(self):
        for terminal in ('failed', 'abandoned'):
            with self.subTest(terminal=terminal):
                match = terminal
                self.state.seed(match, 0, video_id='terminal-id')
                self.state.event(self.state.status(match, 'video', 0)['attemptId'], terminal)
                self.state.seed(match, 1, video_id='verified-id', prompt='Prompt 1')
                self.state.event(self.state.status(match, 'video', 1)['attemptId'], 'completed')
                def call(url, body=None, **kwargs):
                    self.assertNotIn('terminal-id', url)
                    return self.success(url, body, **kwargs)
                result = self.pool.bank(match, self.prompts, self.images, self.root / match,
                    2000, 3000, call=call, download=self.download, verified=['clip-1.mp4'])
                self.assertEqual(len(result['clips']), 1)
                self.assertEqual(result['clips'][0]['file'], 'clip-2.mp4')
                self.assertEqual(self.pool.db.execute('SELECT status FROM video_tasks WHERE match_id=? AND ordinal=0', (match,)).fetchone()[0], terminal)
        self.assertEqual(len(self.posts), 2)

    def test_exhausted_attempts_are_reported_even_after_sqlite_loss(self):
        for ordinal in range(7):
            self.state.seed('a-b', ordinal, prompt=f'Prompt {ordinal}')
            self.state.event(self.state.status('a-b', 'video', ordinal)['attemptId'], 'abandoned')
        result = self.bank(lambda *a, **k: self.fail('no provider calls'))
        self.assertIn('límite de intentos alcanzado (7/7)', result['failures'][0])
        self.assertIn('intentos consumidos 7/7', result['failures'][0])
        self.assertNotIn('plazo, cancelación', '; '.join(result['failures']))

    def test_stale_terminal_tasks_do_not_occupy_available_attempts(self):
        for ordinal in (3, 4):
            self.state.seed('a-b', ordinal, video_id=f'failed-{ordinal}', prompt=f'Prompt {ordinal}')
            self.state.event(self.state.status('a-b', 'video', ordinal)['attemptId'], 'failed')
            self.pool.db.execute('INSERT INTO video_tasks VALUES(?,?,?,?,?,?,?,NULL)',
                ('a-b', ordinal, 'pending', f'failed-{ordinal}', f'Prompt {ordinal}', self.images[0]['url'], 3000))
        result = self.bank(self.success)
        self.assertEqual(len(result['clips']), 2)
        self.assertEqual(len(self.posts), 2)

    def test_cancellation_and_deadline_have_distinct_reasons(self):
        result = self.bank(self.success, cancelled=lambda: True)
        self.assertIn('cancelación', '; '.join(result['failures']))
        result = self.pool.bank('a-b', self.prompts, self.images, self.root, 1000, 3000, call=self.success)
        self.assertIn('plazo de generación agotado', '; '.join(result['failures']))
        self.assertEqual(len(self.posts), 0)

    def test_poll_responses_are_bounded_and_pending_reason_survives_restart(self):
        self.state.seed('a-b', 0)
        def queued(url, **kwargs):
            return {'status': 'queued', 'progress': 15, 'video_id': 'private-video',
                'task_id': 'private-task', 'url': 'https://example.org/x?sig=private'}
        result = self.pool.bank('a-b', self.prompts, self.images, self.root, 1010, 3000, call=queued)
        polls = [d for d in result['diagnostics'] if d['stage'] == 'retrieve-response']
        self.assertEqual(len(polls), 1)
        self.assertEqual(polls[0]['httpStatus'], 200)
        self.assertIn('queued', polls[0]['body'])
        self.assertIn('15', polls[0]['body'])
        detail = '; '.join(result['failures'])
        self.assertIn('plazo de generación agotado', detail)
        self.assertIn('queued', detail)
        self.assertNotIn('private', json.dumps(result))
        other = self.pool.bank('other', self.prompts, self.images, self.root / 'other', 2000, 3000, call=self.success)
        self.assertIn('otra tarea pendiente', '; '.join(other['failures']))
        self.assertEqual(len(self.posts), 0)
        restored = VideoPool(self.root / 'fresh.sqlite', clock=lambda: self.now, sleep=self.sleep, state=self.state)
        self.addCleanup(restored.db.close)
        recovered = restored.bank('a-b', self.prompts, self.images, self.root, 2000, 3000,
            call=self.success, download=self.download, verified=['clip-1.mp4'])
        self.assertEqual(len(recovered['clips']), 1)
        self.assertEqual(len(self.posts), 0)

    def test_real_poll_observer_logs_every_request_and_keeps_only_last_repeated_response(self):
        from common import request_json
        from contextlib import contextmanager
        self.state.seed('a-b', 0)
        calls = []
        observations = []
        self.state.diagnostic = lambda attempt, record: observations.append(record)
        @contextmanager
        def response(request, **kwargs):
            self.assertIsNone(request.data)
            self.assertIn('video_id=old-id&model_name=agnes-video-2.5-flash', request.full_url)
            calls.append(request)
            value = io.BytesIO(json.dumps({'status': 'queued', 'progress': len(calls), 'task_id': 'private'}).encode())
            value.status, value.headers = 200, {'X-Request-ID': 'req-poll'}
            yield value
        logs = io.StringIO()
        with patch('common.urllib.request.urlopen', response), contextlib.redirect_stderr(logs):
            result = self.pool.bank('a-b', self.prompts, self.images, self.root, 1010, 3000, call=request_json)
        polls = [d for d in result['diagnostics'] if d['stage'] == 'retrieve-response']
        self.assertGreater(len(calls), 1)
        self.assertEqual(len(polls), 1)
        self.assertEqual(len([r for r in observations if r['method'] == 'GET']), len(calls))
        self.assertEqual(logs.getvalue().count('"method": "GET"'), len(calls))
        self.assertNotIn('private', logs.getvalue())
        self.assertEqual(polls[0]['requestId'], 'req-poll')
        self.assertEqual(json.loads(result['diagnostics'][-1]['body'].split('última consulta: ')[1])['progress'], len(calls))

    def test_unknown_poll_status_and_repeated_errors_report_recovery_expiry(self):
        self.state.seed('a-b', 0)
        def unknown(url, **kwargs): return {'status': 'unexpected', 'progress': 7}
        result = self.bank(unknown)
        self.assertIn('ventana de recuperación de 60 s agotada', result['failures'][0])
        self.assertIn('unexpected', result['failures'][0])
        self.assertLessEqual(self.now, 1060)
        def unavailable(url, **kwargs):
            raise urllib.error.HTTPError(url, 503, 'down', {}, io.BytesIO(b'{"error":"down"}'))
        second = self.bank(unavailable)
        errors = [d for d in second['diagnostics'] if d['stage'] == 'retrieve']
        self.assertEqual(len(errors), 1)
        self.assertIn('503', second['failures'][0])
        self.assertIn('ventana de recuperación', second['failures'][0])
        self.assertEqual(len(self.posts), 0)
    def download(self,url,path,deadline):
        path.write_bytes(b'fixture')
        return {'path':str(path),'file':path.name,'width':720,'height':1280,'duration':6}
    def bank(self,call,**kwargs):return self.pool.bank('a-b',self.prompts,self.images,self.root,2000,3000,call=call,download=self.download,**kwargs)
    def success(self,url,body=None,headers=None,timeout=None):
        if body:self.posts.append(body);return {'video_id':f'id-{len(self.posts)}'}
        return {'status':'completed','url':'https://example.org/clip.mp4'}
    def test_concurrency_window_starts_tasks_before_polling(self):
        events = []
        def call(url, body=None, **kwargs):
            if body is not None:
                self.posts.append(body); events.append(('post', self.now))
                return {'video_id': f'id-{len(self.posts)}'}
            events.append(('poll', self.now))
            return {'status': 'completed', 'url': 'https://example.org/clip.mp4'}
        with patch.dict(os.environ, {'AGNES_RESOURCE_RETRIES': '3', 'AGNES_VIDEO_CONCURRENCY': '2'}):
            result = self.bank(call)
        self.assertEqual(len(result['clips']), 2)
        self.assertEqual(len(self.posts), 2)
        self.assertEqual([kind for kind, _ in events[:2]], ['post', 'post'])
        posts = [at for kind, at in events if kind == 'post']
        self.assertGreaterEqual(posts[1] - posts[0], 12.1)
        self.assertEqual(result['runPosts'], {'1': 1, '2': 1})

    def test_concurrency_window_preserves_the_three_post_limit(self):
        def call(url, body=None, **kwargs):
            if body is not None:
                self.posts.append(body); return {'video_id': f'vid-{len(self.posts)}'}
            return {'status': 'failed'}
        with patch.dict(os.environ, {'AGNES_RESOURCE_RETRIES': '3', 'AGNES_VIDEO_CONCURRENCY': '2'}):
            result = self.bank(call)
        self.assertEqual(len(self.posts), 6)
        self.assertEqual(result['runPosts'], {'1': 3, '2': 3})

    def test_fake_authority_honors_the_configured_video_window(self):
        self.state.seed('a-b', 0)
        with patch.dict(os.environ, {'AGNES_VIDEO_CONCURRENCY': '2'}):
            self.now += 12.1
            self.assertTrue(self.state.reserve('c-d', 'video', 0, 'Prompt 0', 'agnes-video-2.5-flash', 3000)['canPost'])
            self.now += 12.1
            denied = self.state.reserve('e-f', 'video', 0, 'Prompt 0', 'agnes-video-2.5-flash', 3000)
        self.assertFalse(denied['canPost'])
        self.assertIn('límite de 2 tareas de vídeo simultáneas', denied['reason'])

    def test_concurrent_banks_do_not_duplicate_the_same_attempt(self):
        import fcntl
        lock_path = (self.root/'agnes.sqlite').with_suffix('.video.lock')
        holder = lock_path.open('w')
        self.addCleanup(holder.close)
        fcntl.flock(holder, fcntl.LOCK_EX | fcntl.LOCK_NB)
        self.addCleanup(lambda: fcntl.flock(holder, fcntl.LOCK_UN))
        result = self.bank(self.success)
        self.assertEqual(result['clips'], [])
        self.assertIn('otra generación en curso', result['failures'][0])
        self.assertEqual(len(self.posts), 0)

    def test_diagnostic_events_carry_attempt_stage_and_next_action(self):
        def rejected(url, body=None, **kwargs):
            raise urllib.error.HTTPError(url, 503, 'unavailable', {'X-Request-ID': 'req-9'}, io.BytesIO(b'{"error":"down"}'))
        result = self.bank(rejected)
        creates = [d for d in result['diagnostics'] if d['stage'] == 'create']
        self.assertTrue(creates)
        self.assertTrue(creates[0]['attemptId'])
        self.assertIn('siguiente intento permitido', creates[0]['next'])
        detail = '; '.join(result['failures'])
        self.assertIn('intento=', detail)
        self.assertIn('siguiente:', detail)

    def test_diagnostic_events_go_to_stderr_leaving_stdout_for_json(self):
        import contextlib
        err, out = io.StringIO(), io.StringIO()
        with contextlib.redirect_stderr(err), contextlib.redirect_stdout(out):
            self.pool.diagnostic('a-b', 0, {'at': self.now, 'model': 'x', 'stage': 'create',
                'httpStatus': 503, 'body': 'down', 'requestId': '', 'videoId': None,
                'attemptId': 'attempt-1', 'next': 'reintentar'})
        self.assertIn('agnes-video:', err.getvalue())
        self.assertEqual(out.getvalue(), '')
        record = json.loads(err.getvalue().split('agnes-video: ', 1)[1])
        self.assertEqual(record['attemptId'], 'attempt-1')
        self.assertEqual(record['next'], 'reintentar')

    def test_nested_success_identifier_is_recovered(self):
        def call(url, body=None, **kwargs):
            if body:
                self.posts.append(body)
                return {'data': {'video_id': f'id-{len(self.posts)}'}}
            return {'status': 'completed', 'url': 'https://example.org/clip.mp4'}
        self.assertEqual(len(self.bank(call)['clips']), 2)

    def test_transport_detail_reaches_result_and_survives_restart(self):
        def lost(*args, **kwargs): raise TimeoutError('request timed out')
        first = self.bank(lost)
        self.assertIn('TimeoutError', '; '.join(first['failures']))
        second = self.bank(self.success)
        self.assertIn('TimeoutError', '; '.join(second['failures']))

    def test_http_detail_reaches_result_redacted(self):
        def rejected(url, body=None, **kwargs):
            raise urllib.error.HTTPError(url, 503, 'unavailable', {'X-Request-ID': 'req-42'}, io.BytesIO(b'{"error":"provider unavailable","token":"private-value"}'))
        result = self.bank(rejected)
        detail = '; '.join(result['failures'])
        self.assertIn('req-42', detail)
        self.assertIn('provider unavailable', detail)
        self.assertNotIn('private-value', detail)

    def test_only_missing_verified_clip_is_generated(self):
        result = self.bank(self.success, verified=['clip-0.mp4'])
        self.assertEqual(len(self.posts), 1)
        self.assertEqual(result['clips'][0]['file'], 'clip-1.mp4')
        self.bank(self.success, verified=['clip-0.mp4', 'clip-1.mp4'])
        self.assertEqual(len(self.posts), 1)

    def test_valid_id_survives_failed_remote_acceptance_and_fresh_sqlite(self):
        original = self.state.event
        def event(attempt, kind, **extra):
            if kind == 'accepted': raise ValueError('R2 unavailable')
            return original(attempt, kind, **extra)
        with patch.object(self.state, 'event', event):
            result = self.bank(self.success)
        self.assertEqual(len(self.posts), 1)
        self.assertIn('identificador guardado', result['failures'][0])
        restored = VideoPool(self.root/'fresh.sqlite',clock=lambda:self.now,sleep=self.sleep,state=self.state)
        self.addCleanup(restored.db.close)
        result = restored.bank('a-b',self.prompts,self.images,self.root,2000,3000,call=self.success,download=self.download)
        self.assertEqual(len(result['clips']), 2)
        self.assertEqual(len(self.posts), 2)

    def test_two_successes_are_shared_and_not_regenerated(self):
        first=self.bank(self.success);self.assertEqual(len(first['clips']),2);self.assertEqual(len(self.posts),2)
        second=self.bank(self.success);self.assertEqual(len(second['clips']),2);self.assertEqual(len(self.posts),2)
        self.assertGreaterEqual(self.now,1012.1)
    def test_lost_posts_are_archived_and_bounded_after_restart(self):
        def lost(url,body=None,headers=None,**kwargs):self.posts.append(body);raise TimeoutError()
        self.bank(lost)
        restored=VideoPool(self.root/'agnes.sqlite',clock=lambda:self.now,sleep=self.sleep,state=self.state);self.addCleanup(restored.db.close)
        result=restored.bank('a-b',self.prompts,self.images,self.root,2000,3000,call=self.success,download=self.download)
        self.assertEqual(len(self.posts), 7)
        self.assertIn('límite de intentos alcanzado (7/7)', result['failures'][0])

    def test_confirmed_failures_use_remaining_prompts_at_most_seven_tasks(self):
        def failed(url,body=None,headers=None,**kwargs):
            if body:self.posts.append(body);return {'video_id':f'id-{len(self.posts)}'}
            return {'status':'failed'}
        self.bank(failed)
        self.assertEqual(len(self.posts), 7)
        self.bank(failed)
        self.assertEqual(len(self.posts), 7)
    def test_known_pending_task_is_polled_without_another_post(self):
        self.pool.db.execute('INSERT INTO video_tasks VALUES(?,?,?,?,?,?,?,NULL)',('a-b',0,'pending','old-id','Prompt 0',self.images[0]['url'],3000))
        self.state.seed('a-b',0)
        self.bank(self.success);self.assertEqual(len(self.posts),1)
    def test_known_id_remains_recoverable_when_current_reference_changes(self):
        self.state.seed('a-b',0)
        self.prompts = [self.prompts[0]]
        self.images = [{'url':'https://example.org/new-image.jpg'}]
        result = self.bank(self.success)
        self.assertEqual(len(result['clips']),1)
        self.assertEqual(self.posts,[])
        self.assertEqual(result['clips'][0]['referenceHash'], self.state.status('a-b','video',0)['referenceHash'])
    def test_deadline_and_cancellation_do_not_create_tasks(self):
        self.now=2000;self.bank(self.success);self.assertEqual(self.posts,[])
        self.now=1000;self.bank(self.success,cancelled=lambda:True);self.assertEqual(self.posts,[])
    def test_rate_limit_persists_and_preserves_the_prompt(self):
        def limited(url,body=None,headers=None,**kwargs):self.posts.append(body);raise urllib.error.HTTPError(url,429,'limited',{'Retry-After':'120'},io.BytesIO(b'{"error":"rate limited"}'))
        self.pool.bank('a-b',self.prompts,self.images,self.root,1050,3000,call=limited,download=self.download);self.assertEqual(len(self.posts),1)
        self.assertEqual(self.pool.db.execute('SELECT status FROM video_tasks').fetchone()[0],'limited')
        self.bank(self.success);self.assertGreaterEqual(self.now,1120)

    def test_unproven_429_keeps_quota_and_consumes_distinct_attempts(self):
        cases = [
            (None, {}), (b'', {}), (b'{broken', {}), (b'[]', {}), (b'null', {}),
            (b'{"error":"limited"}' + b' ' * 4096, {}),
            (b'{"error":"limited"}', {'Content-Length':'400'}),
            (b'{"error":NaN}', {}), (b'{"error":"\xff"}', {}),
            (b'{"data":{"task_id":"known-task"}}', {}),
            (b'{"data":[{"resultId":"known-result"}]}', {}),
            (b'{"data":{"video_id":null}}', {}),
        ]
        for index, (body, headers) in enumerate(cases):
            with self.subTest(body=body):
                self.now=1000
                match_id = f'unproven-{index}'
                state = FakeAgnesState(lambda:self.now)
                pool = VideoPool(self.root/f'unproven-{index}.sqlite',clock=lambda:self.now,sleep=self.sleep,state=state)
                self.addCleanup(pool.db.close)
                posts = []
                def limited(url,body=None,**kwargs):
                    posts.append(body)
                    raise urllib.error.HTTPError(url,429,'limited',headers,None if response is None else io.BytesIO(response))
                response = body
                result = pool.bank(match_id,self.prompts,self.images,self.root,2000,3000,call=limited,download=self.download)
                row = state.status(match_id,'video',0)
                self.assertEqual(row['state'],'abandoned')
                self.assertFalse(row['refunded'])
                self.assertEqual(state.quota[row['day']]['video_seconds'], 42)
                self.assertEqual(pool.db.execute('SELECT status FROM video_tasks').fetchone()[0],'abandoned')
                self.assertIn('HTTP 429',result['failures'][0])
                pool.bank(match_id,self.prompts,self.images,self.root,2000,3000,call=self.success,download=self.download)
                self.assertEqual(len(posts), 7)

    def test_unreadable_or_short_body_does_not_prove_rejection(self):
        class Unreadable(io.BytesIO):
            def read(self, size=-1):
                raise http.client.IncompleteRead(b'{"error":"limited"}', 30)
        class ShortRead(io.BytesIO):
            def read(self, size=-1):
                if self.tell() == 0:
                    return super().read(len(b'{"error":"limited"}'))
                return super().read(size)
        for stream in [Unreadable(), ShortRead(b'{"error":"limited"} trailing')]:
            with self.subTest(stream=type(stream).__name__):
                error = urllib.error.HTTPError('https://example.org',429,'limited',{},stream)
                status, _, video_id, rejected = self.pool.error('a-b',0,'create',error)
                self.assertEqual(status,429)
                self.assertIsNone(video_id)
                self.assertFalse(rejected)

    def test_nested_video_id_in_429_is_polled_without_refund_or_duplicate_post(self):
        self.prompts = [self.prompts[0]]
        polls = []
        def call(url,body=None,**kwargs):
            if body:
                self.posts.append(body)
                raise urllib.error.HTTPError(url,429,'limited',{},io.BytesIO(b'{"data":{"videoId":"nested-id"}}'))
            polls.append(url)
            return {'status':'completed','url':'https://example.org/clip.mp4'}
        result = self.bank(call)
        self.assertEqual(len(self.posts),1)
        self.assertEqual(len(result['clips']),1)
        self.assertIn('video_id=nested-id&',polls[0])
        row = self.state.status('a-b','video',0)
        self.assertFalse(row['refunded'])
        self.assertEqual(self.state.quota[row['day']]['video_seconds'],6)
        self.bank(self.success)
        self.assertEqual(len(self.posts),1)

    def test_confirmed_failure_advances_image_and_prompt_and_only_flash(self):
        images=[{'url':f'https://example.org/{i}.jpg'} for i in range(5)]
        def call(url,body=None,**kwargs):
            if body: self.posts.append(body);return {'video_id':f'id-{len(self.posts)}'}
            return {'status':'failed'} if 'id-1&' in url else {'status':'completed','url':'https://example.org/clip.mp4'}
        result=self.pool.bank('a-b',self.prompts,images,self.root,2000,3000,call=call,download=self.download)
        self.assertEqual(len(result['clips']),2)
        self.assertEqual([p['first_frame'] for p in self.posts],[i['url'] for i in images[:3]])
        self.assertEqual([p['prompt'] for p in self.posts],[ANIMATION['prompt']] * 3)
        self.assertTrue(all(p['model']=='agnes-video-2.5-flash' and p['mode']=='keyframe' for p in self.posts))
        self.assertEqual(self.pool.db.execute('select count(*) from video_models').fetchone()[0],3)

    def test_few_images_are_exhausted_before_reuse(self):
        images=[{'url':f'https://example.org/{i}.jpg'} for i in range(2)]
        def call(url,body=None,**kwargs):
            if body: self.posts.append(body);return {'video_id':f'id-{len(self.posts)}'}
            return {'status':'failed'}
        self.pool.bank('a-b',self.prompts,images,self.root,2000,3000,call=call,download=self.download)
        self.assertEqual([p['first_frame'] for p in self.posts],[images[i%2]['url'] for i in range(7)])

    def test_503_without_id_is_redacted_bounded_and_does_not_block_other_matches(self):
        def unavailable(url,body=None,**kwargs):
            self.posts.append(body)
            raise urllib.error.HTTPError(url,503,'unavailable',{'X-Request-ID':'req-1'},io.BytesIO(b'{"detail":"Bearer fake-secret","api_key":"fake-secret","url":"https://example.org/x?sig=secret"}'))
        with patch.dict(os.environ,{'AGNES_API_KEY':'fake-secret'}): result=self.bank(unavailable)
        self.assertEqual(len(self.posts), 7)
        self.assertGreaterEqual(self.now, 1072.6)
        event=json.loads(self.pool.db.execute('select metadata from video_errors').fetchone()[0])
        self.assertEqual(event['httpStatus'],503);self.assertEqual(event['requestId'],'req-1');self.assertEqual(event['stage'],'create')
        self.assertNotIn('fake-secret',event['body']);self.assertNotIn('sig=secret',event['body'])
        self.bank(self.success)
        self.assertEqual(len(self.posts), 7)
        self.pool.bank('other',self.prompts,self.images,self.root,2000,3000,call=self.success,download=self.download)
        self.assertEqual(len(self.posts), 9)

    def test_known_task_recovery_is_bounded_per_run_and_can_resume_after_restart(self):
        self.pool.db.execute('INSERT INTO video_tasks VALUES(?,?,?,?,?,?,?,NULL)',('a-b',0,'pending','old-id','Prompt 0',self.images[0]['url'],3000))
        self.state.seed('a-b',0)
        calls=[]
        def unavailable(url,**kwargs): calls.append(url);raise urllib.error.HTTPError(url,503,'unavailable',{},io.BytesIO(b'{"detail":"temporary"}'))
        self.bank(unavailable)
        self.assertLessEqual(self.now,1060);self.assertGreaterEqual(self.now,1058)
        recovery=self.pool.db.execute('select deadline from video_recovery').fetchone()[0]
        restored=VideoPool(self.root/'agnes.sqlite',clock=lambda:self.now,sleep=self.sleep,state=self.state);self.addCleanup(restored.db.close)
        self.now=1061;before=len(calls)
        restored.bank('a-b',self.prompts,self.images,self.root,2000,3000,call=unavailable,download=self.download)
        self.assertGreater(len(calls),before);self.assertLessEqual(self.now,1121)
        self.assertGreater(restored.db.execute('select deadline from video_recovery').fetchone()[0],recovery)

    def test_recovery_can_succeed_and_following_healthy_tasks_continue(self):
        self.pool.db.execute('INSERT INTO video_tasks VALUES(?,?,?,?,?,?,?,NULL)',('a-b',0,'pending','old-id','Prompt 0',self.images[0]['url'],3000))
        self.state.seed('a-b',0)
        polls=[]
        def call(url,body=None,**kwargs):
            if body: self.posts.append(body);return {'video_id':f'id-{len(self.posts)}'}
            polls.append(url)
            if len(polls)==1: raise urllib.error.HTTPError(url,503,'unavailable',{},io.BytesIO(b'{}'))
            return {'status':'completed','url':'https://example.org/clip.mp4'}
        self.assertEqual(len(self.bank(call)['clips']),2)
        self.assertEqual(len(self.posts),1)
        self.assertTrue(all('model_name=agnes-video-2.5-flash' in url for url in polls))

    def test_creation_error_with_task_id_is_recovered_without_reposting_pair(self):
        def call(url,body=None,**kwargs):
            if body:
                self.posts.append(body)
                if len(self.posts)==1: raise urllib.error.HTTPError(url,503,'unavailable',{},io.BytesIO(b'{"video_id":"known-id"}'))
                return {'video_id':f'id-{len(self.posts)}'}
            return {'status':'completed','url':'https://example.org/clip.mp4'}
        self.assertEqual(len(self.bank(call)['clips']),2);self.assertEqual(len(self.posts),2)

    def test_polling_retry_after_does_not_extend_recovery(self):
        self.pool.db.execute('INSERT INTO video_tasks VALUES(?,?,?,?,?,?,?,NULL)',('a-b',0,'pending','old-id','Prompt 0',self.images[0]['url'],3000))
        self.state.seed('a-b',0)
        def limited(url,**kwargs): raise urllib.error.HTTPError(url,429,'limited',{'Retry-After':'120'},io.BytesIO(b'{}'))
        result=self.bank(limited)
        self.assertEqual(self.now,1000);self.assertEqual(len(result['clips']),0)
        self.assertEqual(self.pool.db.execute('select deadline from video_recovery').fetchone()[0],1060)
        def forbidden(*args,**kwargs): raise AssertionError('Retry-After aún vigente')
        self.bank(forbidden)
        self.pool.bank('other',self.prompts,self.images,self.root,2000,3000,call=forbidden,download=self.download)

    def test_malformed_creation_response_uses_at_most_seven_attempts(self):
        def malformed(url,body=None,**kwargs): self.posts.append(body);return []
        self.bank(malformed)
        self.assertEqual(len(self.posts), 7)
        self.bank(self.success)
        self.assertEqual(len(self.posts), 7)

    def test_empty_prompt_list_uses_only_fixed_instruction_and_keyframe(self):
        result = self.pool.bank('fixed', [], self.images, self.root/'fixed', 2000, 3000,
                                call=self.success, download=self.download)
        self.assertEqual(len(result['clips']), 2)
        self.assertEqual(len(self.posts), 2)
        for body in self.posts:
            self.assertEqual(body['prompt'], ANIMATION['prompt'])
            self.assertEqual(body['mode'], 'keyframe')
            self.assertEqual(body['first_frame'], self.images[0]['url'])
            self.assertNotIn('images', body)

    def test_provider_portrait_is_padded_to_bank_canvas_without_stretching(self):
        source = self.root/'source.mp4'
        subprocess.run(['ffmpeg', '-v', 'error', '-f', 'lavfi', '-i', 'color=c=green:s=720x1260:r=12:d=4',
                        '-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', str(source)], check=True)
        (self.root/'clips').mkdir()
        output = self.root/'clips'/'clip-0.mp4'
        with patch('urllib.request.urlopen', return_value=io.BytesIO(source.read_bytes())):
            saved = self.pool.download('https://example.org/video.mp4', output, 2000)
        probe = json.loads(subprocess.check_output(['ffprobe','-v','error','-select_streams','v:0',
                    '-show_entries','stream=width,height','-of','json',str(output)]))
        self.assertEqual(probe['streams'][0], {'width':720,'height':1280})
        self.assertEqual((saved['width'], saved['height']), (720,1280))
        self.assertFalse(output.with_suffix('.normalized.mp4').exists())
