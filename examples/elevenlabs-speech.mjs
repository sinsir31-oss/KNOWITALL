import { lstat, writeFile } from 'node:fs/promises';
import {generateElevenLabsSpeech} from '../src/elevenlabs-speech.mjs';

const usage = 'Usage: npm run speak -- "Text to read aloud" [output.mp3]';
const [input, outputPath = 'knowitall-speech.mp3', ...extra] = process.argv.slice(2);

async function main() {
  if (input === '--help' || input === '-h') {
    console.log(usage);
    return;
  }

  const text = input?.trim();
  if (!text || !outputPath.trim() || extra.length) throw new Error(usage);

  const outputExists = await lstat(outputPath).then(() => true, error => {
    if (error.code === 'ENOENT') return false;
    throw error;
  });
  if (outputExists) throw new Error(`Output already exists: ${outputPath}`);

  const {audio} = await generateElevenLabsSpeech({text});
  const audioBytes = await new Response(audio).arrayBuffer().catch(() => {
    throw new Error('ElevenLabs audio stream ended before the file could be saved.');
  });
  if (!audioBytes.byteLength) throw new Error('ElevenLabs returned empty audio.');
  await writeFile(outputPath, new Uint8Array(audioBytes), { flag: 'wx' });
  console.log(`Saved speech to ${outputPath}`);
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
