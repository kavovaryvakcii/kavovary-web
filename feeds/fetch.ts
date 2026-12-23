// Sťahovanie feedov. Najprv Node fetch; ak obchod odmietne bežného klienta,
// záložne tools/fetch_impersonate.py (curl_cffi, správa sa ako prehliadač Chrome – ako generate.py).
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';

const run = promisify(execFile);

const HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  Accept: 'application/xml,text/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'sk-SK,sk;q=0.9,en;q=0.8',
};

const TIMEOUT_MS = 180_000;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function fetchNode(url: string): Promise<string> {
  const resp = await fetch(url, { headers: HEADERS, redirect: 'follow', signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
  return new TextDecoder('utf-8').decode(await resp.arrayBuffer());
}

async function fetchImpersonate(url: string): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), 'feed-'));
  const file = join(dir, 'feed.xml');
  try {
    await run('python3', ['tools/fetch_impersonate.py', url, file], { timeout: TIMEOUT_MS + 10_000 });
    return new TextDecoder('utf-8').decode(await readFile(file));
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

/** Obrázok: Node fetch, záložne curl_cffi. Keď server Node odmietne, ďalšie obrázky idú rovno cez curl_cffi. */
let nodeRefused = false;
export async function fetchBinary(url: string): Promise<Buffer> {
  if (!nodeRefused) {
    try {
      const r = await fetch(url, { headers: { ...HEADERS, Accept: 'image/webp,image/*,*/*;q=0.8' }, signal: AbortSignal.timeout(20_000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return Buffer.from(await r.arrayBuffer());
    } catch (e) {
      if (/HTTP 404|HTTP 410/.test((e as Error).message)) throw e;
      nodeRefused = true;
    }
  }
  const dir = await mkdtemp(join(tmpdir(), 'img-'));
  const file = join(dir, 'image');
  try {
    await run('python3', ['tools/fetch_impersonate.py', url, file], { timeout: 30_000 });
    return await readFile(file);
  } catch (e) {
    throw new Error((e as { stderr?: string }).stderr?.trim().split('\n').pop() || 'curl_cffi zlyhalo');
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

export interface FetchResult {
  url: string;
  body: string;
  via: 'node' | 'curl_cffi';
}

/** Skúša adresy po poradí, každú najviac 3-krát. Pri neúspechu hodí chybu so zoznamom pokusov. */
export async function fetchFeed(urls: string[], log: (m: string) => void = console.log): Promise<FetchResult> {
  const errors: string[] = [];
  for (const url of urls) {
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        return { url, body: await fetchNode(url), via: 'node' };
      } catch (e) {
        errors.push(`${url} (pokus ${attempt}, fetch): ${(e as Error).message}`);
      }
      try {
        return { url, body: await fetchImpersonate(url), via: 'curl_cffi' };
      } catch (e) {
        const msg = (e as { stderr?: string }).stderr?.trim() || (e as Error).message;
        errors.push(`${url} (pokus ${attempt}, curl_cffi): ${msg.split('\n').pop()}`);
      }
      log(`  pokus ${attempt} zlyhal: ${errors.at(-1)}`);
      await sleep(3000 * attempt);
    }
  }
  throw new Error(errors.join('\n'));
}
