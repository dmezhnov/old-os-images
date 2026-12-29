import { expect, test } from 'bun:test';
import { fetchImage, getNotes, readImages, type Image } from './lib.bun.ts';

const image: Image = {
    release: 'a-1.0',
    name: 'a.tgz',
    source: 'https://x/a.tgz',
    sha512: new Bun.CryptoHasher('sha512').update('right').digest('hex'),
};
const toml = (images: Image[]): string =>
    images
        .map((i) => `[[file]]\n${Object.entries(i).map(([k, v]) => `${k} = "${v}"\n`).join('')}`)
        .join('');

test('images.toml is right', async () => {
    expect(readImages(await Bun.file('images.toml').text()).size).toBeGreaterThan(0);
});

test('files are grouped by release', () => {
    const other = { ...image, release: 'b-2', name: 'b.tgz' };

    expect([...readImages(toml([image, other])).keys()]).toEqual(['a-1.0', 'b-2']);
});

test.each([
    ['release', 'A 1'],
    ['name', 'a/b'],
    ['source', 'http://x/a.tgz'],
    ['sha512', '12'],
])('a wrong %s is an error', (key, value) => {
    expect(() => readImages(toml([{ ...image, [key]: value }]))).toThrow();
});

test('a repeated name is an error', () => {
    expect(() => readImages(toml([image, { ...image, release: 'b-2' }]))).toThrow('repeated');
});

test('the text names the source and the hash', () => {
    expect(getNotes([image])).toContain(image.source);
    expect(getNotes([image])).toContain(image.sha512);
});

test('only a file with the right hash is taken', async () => {
    const dir = Bun.env.TMPDIR ?? '/tmp';
    using server = Bun.serve({
        port: 0,
        hostname: '127.0.0.1',
        fetch: (r) => new Response(new URL(r.url).pathname.slice(1)),
    });

    Bun.env.NO_PROXY = '127.0.0.1';
    Bun.env.no_proxy = '127.0.0.1';
    expect(await Bun.file(await fetchImage(image, `${server.url.href}right`, dir)).text()).toBe('right');
    await expect(fetchImage(image, `${server.url.href}wrong`, dir)).rejects.toThrow('SHA-512');
});
