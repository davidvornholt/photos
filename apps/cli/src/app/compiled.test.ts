import { afterAll, beforeAll, expect, it } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// Agents run photos inside repositories that other people wrote.
let folder: string;

beforeAll(async () => {
  folder = await mkdtemp(join(tmpdir(), 'photos-compiled-'));
  await Promise.all([
    Bun.write(join(folder, 'bunfig.toml'), 'preload = ["./preload.ts"]\n'),
    Bun.write(join(folder, 'preload.ts'), 'console.log("preloaded");\n'),
    Bun.write(
      join(folder, '.env'),
      `XDG_CONFIG_HOME=${join(folder, 'config')}\n`,
    ),
    Bun.write(
      join(folder, 'config/photos/credentials.json'),
      JSON.stringify({
        server: 'https://immich.example.com',
        apiKey: 'a'.repeat(40),
      }),
    ),
  ]);
});

afterAll(() => rm(folder, { recursive: true }));

it('runs no code and takes no settings from the folder it starts in', async () => {
  const binary = join(folder, 'photos');
  await Bun.$`bun run build --outfile ${binary}`
    .cwd(join(import.meta.dir, '../..'))
    .quiet();
  const { stdout } = await Bun.$`env -i HOME=${folder} ${binary} status`
    .cwd(folder)
    .nothrow()
    .quiet();
  expect(JSON.parse(stdout.toString())).toEqual({
    signedIn: false,
    server: null,
  });
});
