import { lstat, writeFile } from 'node:fs/promises';

const usage = 'Usage: npm run speak -- "Text to read aloud" [output.mp3]';
const [input, outputPath = 'knowitall-speech.mp3', ...extra] = process.argv.slice(2);

async function main() {
  if (input === '--help' || input === '-h') {
    console.log(usage);
    return;
  }

  const text = input?.trim();
  if (!text || !outputPath.trim() || extra.length) throw new Error(usage);

  const apiKey = process.env.ELEVENLABS_API_KEY?.trim();
  if (!apiKey) throw new Error('Set ELEVENLABS_API_KEY in your environment.');

  const outputExists = await lstat(outputPath).then(() => true, error => {
    if (error.code === 'ENOENT') return false;
    throw error;
  });
  if (outputExists) throw new Error(`Output already exists: ${outputPath}`);

  const { ElevenLabsClient } = await import('@elevenlabs/elevenlabs-js').catch(error => {
    if (error.code !== 'ERR_MODULE_NOT_FOUND') throw error;
    throw new Error('Install the SDK with npm install --no-save --package-lock=false @elevenlabs/elevenlabs-js@2.81.0.');
  });
  const client = new ElevenLabsClient({ apiKey });
  const voiceId = process.env.ELEVENLABS_VOICE_ID?.trim() || 's3TPKV1kjDlVtZbl4Ksh';

  let audioBytes;
  try {
    const audio = await client.textToSpeech.convert(voiceId, {
      text,
      modelId: 'eleven_v4',
      outputFormat: 'mp3_44100_128'
    }, { maxRetries: 0 });
    audioBytes = await new Response(audio).arrayBuffer();
  } catch (error) {
    const status = Number.isInteger(error?.statusCode) ? ` (HTTP ${error.statusCode})` : '';
    throw new Error(`ElevenLabs could not generate speech${status}.`);
  }

  if (!audioBytes.byteLength) throw new Error('ElevenLabs returned empty audio.');
  await writeFile(outputPath, new Uint8Array(audioBytes), { flag: 'wx' });
  console.log(`Saved speech to ${outputPath}`);
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
