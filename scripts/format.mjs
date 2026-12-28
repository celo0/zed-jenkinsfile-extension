import { execFileSync } from 'node:child_process';
import { readFileSync, realpathSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';

// Zed replaces the buffer with everything written to stdout.
console.log = console.info = console.error;

function loadGroovyLint() {
    // Prefer the pinned local version. Keep existing global installations working.
    let require = createRequire(import.meta.url);
    try {
        require.resolve('npm-groovy-lint');
    } catch {
        const bin = execFileSync('which', ['npm-groovy-lint'], { encoding: 'utf8' }).trim();
        require = createRequire(realpathSync(bin));
    }
    return {
        GroovyLint: require('npm-groovy-lint').default,
        classpath: join(dirname(require.resolve('npm-groovy-lint')), 'java', 'groovy', 'lib', '*'),
    };
}

// CodeNarc can change literal whitespace in shell scripts and data files.
// Match the strings before applying any edit to the buffer.
function finishFormatting(source, formatted, classpath, width) {
    const alignCalls = Number.isInteger(width) && width > 0 &&
        (formatted.includes('sh(') || formatted.includes('withCredentials('));
    if (!alignCalls && (source === formatted || !/['"/]/.test(source))) return formatted;
    const [before, after, padding] = JSON.parse(execFileSync('java', [
        '-cp', classpath, 'groovy.ui.GroovyMain',
        fileURLToPath(new URL('./inspectBuffers.groovy', import.meta.url)),
    ], { input: JSON.stringify([source, formatted]), encoding: 'utf8' }));
    if (before.length !== after.length) {
        throw new Error('Formatting changed the number of Groovy strings.');
    }

    const edits = after.map(([start, end], index) => {
        const original = source.slice(...before[index]);
        const updated = formatted.slice(start, end);
        // The formatter can also convert double quotes to single quotes.
        // Refuse to splice a literal into a different expression if the
        // remaining characters no longer match in order.
        if (original.replace(/[\s'"]/g, '') !== updated.replace(/[\s'"]/g, '')) {
            throw new Error('Could not safely match a formatted Groovy string.');
        }
        return [start, end, original];
    });
    if (alignCalls) {
        for (const [start, base, closing] of padding) {
            edits.push([start, start, ' '.repeat(closing ? base : base + width)]);
        }
        edits.sort(([a, b], [c, d]) => a - c || b - d);
    }

    let output = '';
    let cursor = 0;
    for (const [start, end, replacement] of edits) {
        output += formatted.slice(cursor, start) + replacement;
        cursor = end;
    }
    return output + formatted.slice(cursor);
}

async function format(source, filename) {
    // Empty input triggers a directory scan. Version 19 also strips leading
    // quotes from option values, including the source text.
    if (!source.trim() || /^['"]/.test(source)) return source;

    const { GroovyLint, classpath } = loadGroovyLint();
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
    const width = result.options?.rules?.Indentation?.spacesPerIndentLevel;
    return finishFormatting(source, file.updatedSource, classpath, width);
}

try {
    const source = readFileSync(0, 'utf8');
    process.stdout.write(await format(source, process.argv[2]));
} catch (error) {
    console.error('npm-groovy-lint:', error.message);
    process.exitCode = 1;
}
