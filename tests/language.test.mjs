import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test, { after, before } from 'node:test';

const root = new URL('../', import.meta.url);
const temp = mkdtempSync(join(tmpdir(), 'jenkinsfile-queries-'));
const grammar = 'grammars/groovy';
const library = join(temp, 'groovy.so');
const read = path => readFileSync(new URL(path, root), 'utf8');
const run = (command, ...args) => execFileSync(command, args, {
    cwd: root, encoding: 'utf8', stdio: 'pipe',
    env: { ...process.env, XDG_CACHE_HOME: temp },
});
const treeSitter = (command, ...args) =>
    run('tree-sitter', command, '--lib-path', library, '--lang-name', 'groovy', ...args);

after(() => rmSync(temp, { recursive: true, force: true }));
before(() => {
    const rev = read('extension.toml').match(/^rev = "([a-f0-9]+)"/m)[1];
    assert.equal(run('git', '-C', grammar, 'rev-parse', 'HEAD').trim(), rev,
        'Rebuild the dev extension in Zed to update grammars/groovy');
    run('tree-sitter', 'build', '-o', library, grammar);
});

// Read byte ranges, not the CLI's display text, which can span multiple lines.
function query(name, source) {
    const file = join(temp, 'Jenkinsfile');
    writeFileSync(file, source);
    const result = treeSitter('query', '-c', `languages/jenkinsfile/${name}.scm`, file);
    const bytes = Buffer.from(source);
    const rows = [0];
    bytes.forEach((byte, i) => { if (byte === 10) rows.push(i + 1); });
    const capture = /^ +pattern: +\d+, capture: \d+ - ([\w.]+), start: \((\d+), (\d+)\), end: \((\d+), (\d+)\)/gm;
    const matches = Array.from(result.matchAll(capture), ([, scope, r, c, endR, endC]) => ({
        scope, text: bytes.toString('utf8', rows[r] + Number(c), rows[endR] + Number(endC)),
    }));
    return scope => matches.filter(m => m.scope === scope).map(m => m.text);
}

test('all examples parse with the pinned Groovy grammar', () => {
    const files = readdirSync(new URL('examples/', root)).map(name => 'examples/' + name);
    treeSitter('parse', '-q', ...files);
});

test('tool and step names keep their color after trailing comments', () => {
    const source = read('examples/tools.jenkinsfile');
    for (const text of [source, source.replace(/ *\/\/.*$/gm, ''), source.replaceAll('//', '// ')]) {
        const captures = query('highlights', text);
        const tools = ['maven', 'jdk', 'ant'];
        assert.deepEqual(captures('function').filter(name => tools.includes(name)), tools);
        assert.equal(captures('comment').length, text.includes('//') ? 3 : 0);
        assert.ok(captures('keyword').includes('tools'));
    }
    const steps = query('highlights', "node { echo 'hi' // note\n sh 'date' // next\n customTool 'one' }");
    assert.deepEqual(steps('function'), ['node', 'echo', 'sh', 'customTool']);
});

test('directives stay distinct from arguments, plain variables and method calls', () => {
    const directives = query('highlights', read('examples/release.jenkinsfile'))('keyword');
    for (const name of ['beforeAgent', 'anyOf', 'allOf', 'branch', 'buildingTag', 'expression']) {
        assert.ok(directives.includes(name), name);
    }
    const captures = query('highlights', `pipeline {
        agent any // use the default
        stages {
            stage('Test') { steps { script { def branch = 'main'; git.branch(branch) } } }
        }
    }`);
    assert.deepEqual(captures('keyword'), ['pipeline', 'agent', 'stages', 'stage', 'steps', 'script', 'def']);
    assert.deepEqual(captures('constant.builtin'), ['any']);
});

test('Jenkins globals in both Groovy interpolation forms', () => {
    const text = 'echo "$env.JOB_NAME ${env.BUILD_NUMBER} $params.TARGET $currentBuild.result $other.x"';
    assert.deepEqual(query('highlights', text)('variable.special'),
        ['env.JOB_NAME', 'env', 'params.TARGET', 'currentBuild.result']);
});

test('Bash only receives shell fragments from sh calls', () => {
    const captures = query('injections', `node {
        echo 'hello' // the parser may split the next command
        sh 'whoami'
        sh("uname")
        sh(label: 'build', script: "echo \${env.JOB_NAME} ok")
        sh script: '''set -e
make''', returnStatus: true
        bat 'dir'
        steps.sh 'other'
    }`);
    assert.deepEqual(captures('injection.content'), ['whoami', 'uname', 'echo ', ' ok', 'set -e\nmake']);
    assert.match(read('languages/jenkinsfile/injections.scm'), /#set! injection.language "bash"/);
});

test('multiline conditions, switch cases and their bodies have indentation ranges', () => {
    const captures = query('indents', read('examples/branches.jenkinsfile'));
    assert.ok(captures('indent').some(text => text.startsWith('(\n') && text.includes('params.RUN_TESTS')));
    assert.ok(captures('indent').some(text => /^\{\s+case/.test(text)));
    assert.equal(captures('start').filter(s => s === ':').length, 3);
    assert.deepEqual(captures('outdent').map(text => text.split(':')[0]), ["case 'staging'", 'default']);
});

test('outline keeps the pipeline and stages when helpers follow the pipeline', () => {
    const source = read('examples/Jenkinsfile') + "\ndef runTests() { echo 'ok' }\n";
    assert.deepEqual(query('outline', source)('name'), ['pipeline', "'Build'", "'Test'", 'runTests']);
    assert.deepEqual(query('outline', read('examples/build.jenkinsfile'))('name'), ["'Checkout'", "'Build'"]);
    const objects = query('textobjects', read('examples/release.jenkinsfile'));
    assert.deepEqual(objects('function.around').map(s => s.split('(')[0]), ['def announce', 'stage']);
    assert.ok(objects('function.inside').some(text => text.startsWith('steps')));
});

test('comment and string scopes protect auto-closing without hiding interpolation', () => {
    const text = 'node { // [\n /* ( */ echo """value ${env.NAME}"""\n}';
    const scopes = query('overrides', text);
    assert.deepEqual(scopes('comment.inclusive'), ['// [']);
    assert.deepEqual(scopes('comment'), ['/* ( */']);
    assert.deepEqual(scopes('interpolation'), ['${env.NAME}']);
    assert.deepEqual(scopes('string'), ['"""value ${env.NAME}"""']);
    const pairs = query('brackets', text);
    assert.deepEqual(pairs('open'), ['{', '"""', '{']);
    assert.deepEqual(pairs('close'), ['}', '"""', '}']);
});
