import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

const root = new URL('../', import.meta.url);
const settings = JSON.parse(readFileSync(new URL('.zed/settings.json', root)));
const { command, arguments: args } = settings.languages.Jenkinsfile.formatter.external;

function format(input, filename) {
    return spawnSync(command, args.map(arg => arg === '{buffer_path}' ? filename : arg), {
        input, cwd: root, encoding: 'utf8', timeout: 60000,
        env: { ...process.env, JENKINSFILE_NO_SERVER: '1' },
    });
}

for (const filename of ['examples/Jenkinsfile', 'examples/build.jenkinsfile']) {
    test(`formats ${filename} and preserves the result on a second pass`, () => {
        const expected = readFileSync(new URL(filename, root), 'utf8');
        const unformatted = expected.replace(/^ +/gm, '').replaceAll(' {', '{');
        for (const input of [unformatted, expected]) {
            const result = format(input, filename);
            assert.equal(result.status, 0, result.stderr);
            assert.equal(result.stdout, expected);
        }
    });
}

test('uses project settings and formats the buffer without changing the file on disk', t => {
    const dir = mkdtempSync(join(tmpdir(), 'pipeline with spaces-'));
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    const filename = join(dir, 'build.jenkinsfile');
    writeFileSync(filename, '// on disk\n');
    writeFileSync(join(dir, '.groovylintrc.json'), JSON.stringify({
        extends: 'recommended-jenkinsfile',
        rules: { Indentation: { spacesPerIndentLevel: 2 } },
    }));
    const result = format("node{\necho 'Build ✓'\n}\n", filename);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, "node {\n  echo 'Build ✓'\n}\n");
    assert.equal(readFileSync(filename, 'utf8'), '// on disk\n');
});

test('reports syntax errors without writing to stdout', () => {
    const result = format('pipeline { agent any\n', 'examples/Jenkinsfile');
    assert.equal(result.status, 1);
    assert.equal(result.stdout, '');
    assert.match(result.stderr, /npm-groovy-lint/);
});

test('preserves blank buffers and empty string literals', () => {
    for (const input of ['', '   \n', "''", '""']) {
        const result = format(input, '.jenkinsfile');
        assert.equal(result.status, 0, result.stderr);
        assert.equal(result.stdout, input);
    }
});
