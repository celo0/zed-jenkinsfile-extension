import { execFileSync } from 'node:child_process';
import { readFileSync, realpathSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

// Zed replaces the buffer with everything written to stdout.
console.log = console.info = console.error;

function loadGroovyLint() {
    // Resolve the package through npm's global executable symlink.
    const bin = execFileSync('which', ['npm-groovy-lint'], { encoding: 'utf8' }).trim();
    return createRequire(realpathSync(bin))('npm-groovy-lint').default;
}

async function format(source, filename) {
    // Empty input triggers a directory scan. Version 19 also strips leading
    // quotes from option values, including the source text.
    if (!source.trim() || /^['"]/.test(source)) return source;

    const GroovyLint = loadGroovyLint();
    const result = await new GroovyLint({
        source,
        sourcefilepath: resolve(filename || 'Jenkinsfile'),
        format: true,
        output: 'none',
        failon: 'error',
        nolintafter: true,
        noserver: process.env.JENKINSFILE_NO_SERVER === '1',
    }).run();

    const file = result.lintResult?.files?.[0];
    if (result.status !== 0 || !file?.updatedSource?.trim()) {
        const error = file?.errors?.find(e => !e.fixed && e.severity === 'error');
        throw new Error(result.error?.msg || error?.msg || 'Failed to format the Jenkinsfile.');
    }
    return file.updatedSource;
}

try {
    const source = readFileSync(0, 'utf8');
    process.stdout.write(await format(source, process.argv[2]));
} catch (error) {
    console.error('npm-groovy-lint:', error.message);
    process.exitCode = 1;
}
