export type Image = {
    release: string;
    name: string;
    source: string;
    sha512: string;
};

/** The rows of images.toml by release; a wrong or repeated row is an error. */
export function readImages(toml: string): Map<string, Image[]> {
    const { file: images } = Bun.TOML.parse(toml) as { file: Image[] };
    const names = new Set<string>();

    for (const { release, name, source, sha512 } of images) {
        if (!/^[a-z]+-[a-z0-9.]+$/.test(release))
            throw new Error(`${name}: wrong release ${release}`);
        else if (!/^[\w.-]+$/.test(name) || names.has(name))
            throw new Error(`${name}: a wrong or repeated name`);
        else if (!source.startsWith('https://'))
            throw new Error(`${name}: the source is not an https address`);
        else if (!/^[0-9a-f]{128}$/.test(sha512))
            throw new Error(`${name}: wrong SHA-512`);
        else names.add(name);
    }

    return Map.groupBy(images, (image) => image.release);
}

/** The text of a release: the source and the hash of each file. */
export function getNotes(images: Image[]): string {
    return [
        'Unchanged files of an old operating system release.',
        ...images.map(
            ({ name, source, sha512 }) =>
                `- **${name}**\n  Source: ${source}\n  SHA-512: \`${sha512}\``,
        ),
    ].join('\n\n');
}

/** Downloads a file into the directory; a hash other than that of the row is an error. */
export async function fetchImage(
    image: Image,
    url: string,
    dir: string,
): Promise<string> {
    const path = `${dir}/${image.name}`;

    await run(['curl', '-fsSL', '--retry', '5', '--retry-all-errors', '-o', path, url]);

    const hasher = new Bun.CryptoHasher('sha512');

    for await (const chunk of Bun.file(path).stream()) hasher.update(chunk);

    const sum = hasher.digest('hex');

    if (sum !== image.sha512)
        throw new Error(`${url}: SHA-512 ${sum}, not ${image.sha512}`);

    return path;
}

/** Runs a command and returns its output; a failure is an error with its stderr. */
export async function run(cmd: string[]): Promise<string> {
    const p = Bun.spawn(cmd, { stdout: 'pipe', stderr: 'pipe' });
    const [out, err, code] = await Promise.all([
        p.stdout.text(),
        p.stderr.text(),
        p.exited,
    ]);

    if (code !== 0)
        throw new Error(`${cmd.join(' ')}: exit ${code}\n${err.trim()}`);

    return out;
}
