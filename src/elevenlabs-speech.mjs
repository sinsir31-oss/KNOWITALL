import {env} from 'node:process';

const MODEL = 'eleven_v4';
const GEORGE_VOICE = 's3TPKV1kjDlVtZbl4Ksh';
const CONTENT_TYPES = new Map([
  ['mp3_44100_128', 'audio/mpeg'],
  ['pcm_24000', 'audio/pcm']
]);

/** Request one stream for text already approved by the calling application. */
export async function generateElevenLabsSpeech({
  text,
  apiKey = env.ELEVENLABS_API_KEY,
  voiceId = env.ELEVENLABS_VOICE_ID?.trim() || GEORGE_VOICE,
  outputFormat = 'mp3_44100_128',
  signal
} = {}) {
  if (typeof text !== 'string' || !text.trim()) throw new Error('Speech text is required.');
  if (typeof apiKey !== 'string' || !apiKey.trim()) throw new Error('Set ELEVENLABS_API_KEY in your environment.');
  if (typeof voiceId !== 'string' || !voiceId.trim()) throw new Error('An ElevenLabs voice ID is required.');
  const contentType = CONTENT_TYPES.get(outputFormat);
  if (!contentType) throw new Error('Use mp3_44100_128 or pcm_24000 for speech output.');
  signal?.throwIfAborted();

  const {ElevenLabsClient} = await import('@elevenlabs/elevenlabs-js').catch(error => {
    if (error.code !== 'ERR_MODULE_NOT_FOUND') throw error;
    throw new Error('Install the SDK with npm install --no-save --package-lock=false @elevenlabs/elevenlabs-js@2.81.0.');
  });
  signal?.throwIfAborted();
  const client = new ElevenLabsClient({
    apiKey: apiKey.trim(),
    fetch: (url, init) => fetch(url, {...init, redirect: 'error', cache: 'no-store'})
  });

  let audio, headers;
  try {
    const result = await client.textToSpeech.stream(voiceId.trim(), {
      text,
      modelId: MODEL,
      outputFormat
    }, {maxRetries: 0, timeoutInSeconds: 30, abortSignal: signal}).withRawResponse();
    audio = result.data;
    headers = result.rawResponse.headers;
  } catch (error) {
    signal?.throwIfAborted();
    const status = Number.isInteger(error?.statusCode) ? ` (HTTP ${error.statusCode})` : '';
    throw new Error(`ElevenLabs could not generate speech${status}.`);
  }

  const mime = headers.get('content-type')?.split(';', 1)[0]?.toLowerCase();
  if (!audio || (mime !== contentType && mime !== 'application/octet-stream')) {
    await audio?.cancel().catch(() => {});
    throw new Error('ElevenLabs returned an unexpected audio format.');
  }
  const requestId = headers.get('request-id');
  const count = headers.get('x-character-count');
  return {
    audio,
    contentType,
    requestId: requestId && /^[\w-]{1,120}$/.test(requestId) ? requestId : null,
    characterCount: count && /^\d+$/.test(count) && Number.isSafeInteger(Number(count)) ? Number(count) : null
  };
}
