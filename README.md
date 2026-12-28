# Jenkinsfile for Zed

A local [Zed](https://zed.dev/) extension for editing Declarative and Scripted [Jenkins pipelines](https://www.jenkins.io/doc/book/pipeline/syntax/). Jump to a stage by name, highlight Jenkins directives and shell scripts, and indent nested blocks as you type.

![Zed displaying the same highlight for maven, jdk and ant with trailing comments and Bash highlighting inside sh](docs/jenkinsfile.png)

## Installation

1. Clone the repository. Keep the directory in place while the dev extension is installed.

   ```sh
   git clone https://github.com/celo0/zed-jenkinsfile-extension.git
   ```

2. In Zed’s command palette, run `zed: install dev extension` and select the cloned directory containing [extension.toml](extension.toml).
3. Open a `Jenkinsfile` and check that **Jenkinsfile** appears in the status bar.

**Upgrading from 0.1.0** — In Zed's Extensions view, find Jenkinsfile and click **Rebuild**. Reopen the buffer to load the new queries.

Zed builds the [Groovy Tree-sitter grammar](https://github.com/murtaza64/tree-sitter-groovy) during installation and [downloads the WASI SDK](https://zed.dev/docs/extensions/developing-extensions#developing-an-extension-locally) if needed. No separate Groovy extension is required. Node.js and Java are only needed for formatting.

## Navigate a pipeline

Open the [Declarative example](examples/Jenkinsfile), run `outline: toggle`, and type `Test` to jump directly to that stage. In the [Scripted example](examples/build.jenkinsfile), try `Checkout`. The outline also lists function definitions.

- [Tools and shell scripts](examples/tools.jenkinsfile) shows inline comments, `$env.JOB_NAME`, `${env.BUILD_NUMBER}` and Bash inside `sh`. Named arguments such as `sh(label: 'Test', script: 'make test')` highlight just the script.
- [Release](examples/release.jenkinsfile) uses nested `when` conditions and a helper. In Vim mode, use `af` or `if` to select a stage or function with or without its wrapper.
- [Branch selection](examples/branches.jenkinsfile) demonstrates four-space indentation for multiline conditions and `switch` cases.

The pinned Groovy grammar expects `pipeline` last. The [outline still lists the pipeline and helpers](docs/outline.png) when helpers follow the pipeline, although the grammar can mark the block as an error. Put helpers first for a clean parse.

## File detection

Zed recognizes `Jenkinsfile`, `JenkinsFile`, `jenkinsfile`, `.jenkinsfile`, and names such as `build.jenkinsfile`. If Zed selects **Groovy** or you use names such as `Jenkinsfile.dev`, run `zed: open settings file` and merge the following entry into your settings. Reopen the file to apply the change.

```json
{
  "file_types": {
    "Jenkinsfile": [
      "Jenkinsfile", "JenkinsFile", "jenkinsfile", ".jenkinsfile",
      "*.jenkinsfile", "*.Jenkinsfile", "Jenkinsfile.*"
    ]
  }
}
```

## Optional formatting

On macOS and Linux, you can use [npm-groovy-lint](https://github.com/nvuillam/npm-groovy-lint) as an [external formatter](https://zed.dev/docs/reference/all-settings#formatter). It formats Groovy source code. Use Jenkins to validate your pipeline.

With Node.js 22.13+ and Java 17+ on your `PATH`, run these commands from the cloned directory.

```sh
npm ci --ignore-scripts
realpath scripts/format.mjs
```

Run `zed: open settings file` and merge the following into your settings. If you already have a `languages` object, add just the `Jenkinsfile` entry. Replace the script path with the output of `realpath` and keep `{buffer_path}` as written.

```json
{
  "languages": {
    "Jenkinsfile": {
      "format_on_save": "off",
      "formatter": {
        "external": {
          "command": "node",
          "arguments": ["/absolute/path/to/scripts/format.mjs", "{buffer_path}"]
        }
      }
    }
  }
}
```

Run `editor: format` to format the active file. This repository's [project settings](.zed/settings.json) use manual formatting with a relative script path. To opt into formatting on save, set `format_on_save` to `"on"` in the relevant project.

<details>
<summary>Formatter behavior and troubleshooting</summary>

- Zed passes the current buffer to [the adapter](scripts/format.mjs) over standard input. The file path lets the formatter find project settings such as `.groovylintrc.json`. Only Zed writes to the file.
- The adapter uses the Groovy lexer bundled with `npm-groovy-lint` to preserve tabs, blank lines and trailing spaces inside literals, including multiline shell scripts. When it cannot safely match literals, it aborts the edit. For standalone `sh(...)` and `withCredentials([...])` calls it also fills in missing indentation on argument lines that start in column zero.
- A syntax error leaves the buffer unchanged. Run `zed: open log` to inspect errors and check that Zed can find `node` and `java` on its `PATH`. The adapter prefers the project's pinned formatter and falls back to an existing global installation of `npm-groovy-lint@19`.
- The first run may take a few seconds while Java starts. Set `JENKINSFILE_NO_SERVER=1` in Zed’s environment to disable CodeNarc server reuse.
- For SSH projects, install the repository and formatter dependencies on the remote host. Use the adapter's absolute path in the remote project's `.zed/settings.json`.

</details>

## Development

Rebuild the dev extension to populate `grammars/groovy` with the commit pinned in [extension.toml](extension.toml). Install the Tree-sitter CLI (tested with 0.26.9) and a C compiler. Run the following commands from the repository root.

```sh
node --test tests/language.test.mjs
```

For the full suite, install the optional formatter dependencies above. The last command prints a formatted example to standard output.

```sh
npm test
node scripts/format.mjs examples/Jenkinsfile < examples/Jenkinsfile
```

See the [changelog](CHANGELOG.md) for version history.

## License

[MIT](LICENSE)
