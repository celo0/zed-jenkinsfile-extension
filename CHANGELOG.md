# Changelog

## 0.2.0

- Keep tool names and pipeline steps highlighted after inline comments.
- Recognize more Jenkins conditions and both forms of Groovy string interpolation.
- Highlight Bash inside `sh` calls, including named `script` arguments.
- Indent multiline conditions, switch bodies and case labels. Respect string and comment scopes during auto-closing.
- Keep the pipeline in the outline when helper functions follow it. Support Vim function text objects for stages and helpers.
- Protect Groovy string contents during external formatting. Use manual formatting by default in this project.
- Fill in missing indentation for multiline `sh` and `withCredentials` arguments.
- Add regression tests, example pipelines and a local formatter dependency.

## 0.1.0

- Initial support for Declarative and Scripted pipelines, stage navigation and optional formatting.
