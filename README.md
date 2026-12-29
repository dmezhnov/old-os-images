# old-os-images

Unchanged files of old operating system releases, for tests that must run on them. The archives they come from are slow or often do not answer; GitHub does.

There is one release per system and version, for example [freebsd-12.0](https://github.com/dmezhnov/old-os-images/releases/tag/freebsd-12.0). A file has a lasting address:

```text
https://github.com/dmezhnov/old-os-images/releases/download/<release>/<name>
```

[images.toml](images.toml) lists all files with their sources and SHA-512 hashes.

## Adding a file

1. Add a row to `images.toml`, with the hash that the publisher of the system gives.
2. Run the workflow: `gh workflow run release.yml`. It uploads the files that are missing, after checking their hashes.

The files belong to their authors and keep their licences.
