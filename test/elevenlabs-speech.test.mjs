import test from 'node:test';
import assert from 'node:assert/strict';
import {generateElevenLabsSpeech} from '../src/elevenlabs-speech.mjs';

const apiKey = 'test-provider-key';
const voiceId = 'test-voice';
const text = 'A completed reply.';
const hasSdk = await import('@elevenlabs/elevenlabs-js').then(() => true, error => {
  if (error.code === 'ERR_MODULE_NOT_FOUND') return false;
  throw error;
});
const requiresSdk = {skip: hasSdk ? false : 'The optional ElevenLabs SDK is absent.'};

test('speech validates inputs and honors an already canceled operation before contacting a provider', async () => {
  await assert.rejects(generateElevenLabsSpeech({text: ' '}), /text is required/);
  await assert.rejects(generateElevenLabsSpeech({text, apiKey: ''}), /ELEVENLABS_API_KEY/);
  await assert.rejects(generateElevenLabsSpeech({text, apiKey, outputFormat: 'unknown'}), /PCM|pcm_24000/);
  await assert.rejects(generateElevenLabsSpeech({text, apiKey, signal: AbortSignal.abort()}), {name: 'AbortError'});
});

test('official SDK delivers Eleven v4 PCM and exposes safe receipt fields', requiresSdk, async t => {
  const bytes = new Uint8Array([1, 2, 3, 4]);
  const fetch = t.mock.method(globalThis, 'fetch', async () => new Response(bytes, {
    headers: {'content-type': 'audio/pcm', 'request-id': 'receipt-id', 'x-character-count': '18'}
  }));

  const result = await generateElevenLabsSpeech({text, apiKey, voiceId, outputFormat: 'pcm_24000'});
  assert.equal(fetch.mock.calls.length, 1);
  const [url, request] = fetch.mock.calls[0].arguments;
  assert.equal(String(url), 'https://api.elevenlabs.io/v1/text-to-speech/test-voice/stream?output_format=pcm_24000');
  assert.equal(request.method, 'POST');
  assert.equal(request.redirect, 'error');
  assert.equal(new Headers(request.headers).get('xi-api-key'), apiKey);
  assert.deepEqual(JSON.parse(request.body), {text, model_id: 'eleven_v4'});
  assert.equal(result.contentType, 'audio/pcm');
  assert.equal(result.requestId, 'receipt-id');
  assert.equal(result.characterCount, 18);
  assert.deepEqual(new Uint8Array(await new Response(result.audio).arrayBuffer()), bytes);
});

test('official SDK does not retry a failed synthesis or disclose provider error details', requiresSdk, async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json({detail: text}, {status: 429}));
  await assert.rejects(generateElevenLabsSpeech({text, apiKey, voiceId}), {
    message: 'ElevenLabs could not generate speech (HTTP 429).'
  });
  assert.equal(fetch.mock.calls.length, 1);
});
