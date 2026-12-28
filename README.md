# Jenkinsfile for Zed

A community extension for editing [Jenkins pipelines](https://www.jenkins.io/doc/book/pipeline/syntax/) in [Zed](https://zed.dev/). Jump to a stage by name, highlight Jenkins directives, and automatically indent nested blocks in both Declarative and Scripted pipelines.

## Installation

1. Clone the repository. Keep the directory in place while the dev extension is installed.

   ```sh
   git clone https://github.com/celo0/zed-jenkinsfile-extension.git
   ```

2. In Zed’s command palette, run `zed: install dev extension` and select the cloned directory containing [extension.toml](extension.toml).
3. Open a `Jenkinsfile` and check that **Jenkinsfile** appears in the status bar.

Zed builds the [Groovy Tree-sitter grammar](https://github.com/murtaza64/tree-sitter-groovy) during installation and [downloads the WASI SDK](https://zed.dev/docs/extensions/developing-extensions#developing-an-extension-locally) if needed. No separate Groovy extension is required. Node.js and Java are only needed for formatting.

## Navigate a pipeline

Open the [Declarative example](examples/Jenkinsfile), run `outline: toggle`, and type `Test` to jump directly to that stage. In the [Scripted example](examples/build.jenkinsfile), try `Checkout`. The outline also lists function definitions.

The highlighter distinguishes directives such as `agent`, `stages`, and `post` from ordinary Groovy calls. It also recognizes Jenkins globals such as `env`, `params`, `scm`, and `currentBuild`. Matching brackets and four-space indentation work as you type.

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
npm install --global npm-groovy-lint@19
realpath scripts/format.mjs
```

Run `zed: open settings file` and merge the following into your settings. If you already have a `languages` object, add just the `Jenkinsfile` entry. Replace the script path with the output of `realpath` and keep `{buffer_path}` as written.

```json
{
  "languages": {
    "Jenkinsfile": {
      "format_on_save": "on",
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

Save a file or run `editor: format`. For manual formatting only, set `format_on_save` to `"off"`. This repository’s [project settings](.zed/settings.json) already enable formatting on save with a relative script path.

<details>
<summary>Formatter behavior and troubleshooting</summary>

- Zed passes the current buffer to [the adapter](scripts/format.mjs) over standard input. The file path lets the formatter find project settings such as `.groovylintrc.json`. Only Zed writes to the file.
- A syntax error leaves the buffer unchanged. Run `zed: open log` to inspect errors and check that Zed can find `node`, `java`, and `npm-groovy-lint` on its `PATH`.
- The first run may take a few seconds while Java starts. Set `JENKINSFILE_NO_SERVER=1` in Zed’s environment to disable CodeNarc server reuse.
- For SSH projects, install the dependencies and copy the adapter to the remote host. Use its absolute path in the remote project’s `.zed/settings.json`.

</details>

## Development

After editing the [language queries](languages/jenkinsfile), rebuild the dev extension in Zed’s Extensions view and check the outline and highlighting in both examples.

With the formatter dependencies installed, run the tests from the repository root. The second command prints the formatted example to standard output.

```sh
node --test tests/format.test.mjs
node scripts/format.mjs examples/Jenkinsfile < examples/Jenkinsfile
```

## License

[MIT](LICENSE)
