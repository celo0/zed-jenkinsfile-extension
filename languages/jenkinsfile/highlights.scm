[(comment) (shebang)] @comment
(groovy_doc) @comment.doc
(annotation) @attribute

[
  "pipeline" "def" "import" "package" "class" "extends" "as" "instanceof" "new"
  "if" "else" "for" "in" "do" "while" "switch" "case" "default" "return"
  "try" "catch" "finally" "assert" "final" "static" "private" "public" "protected"
  (break) (continue)
] @keyword

(builtintype) @type
(boolean_literal) @boolean
(null) @constant
(number_literal) @number
(string) @string
(escape_sequence) @string.escape
(interpolation "$" @punctuation.special)
["(" ")" "[" "]" "{" "}"] @punctuation.bracket
["," "." ":"] @punctuation.delimiter
[
  "=" "==" "!=" "<" ">" ">=" "<=" "=~" "==~" "!" "&&" "||"
  "+" "-" "*" "/" "%" "<<" ">>" "?." "?:" "*." ".." "?" "->"
  "++" "--" "+=" "-=" "*=" "/=" "**" "&" "|" "^" "<=>"
] @operator

(identifier) @variable
((identifier) @constant (#match? @constant "^[A-Z][A-Z0-9_]+$"))
((identifier) @variable.special
  (#any-of? @variable.special "env" "params" "currentBuild" "scm"))
; Shorthand GStrings use a single identifier for the entire dotted path.
(interpolation (identifier) @variable.special
  (#match? @variable.special "^(env|params|currentBuild|scm)[.]"))
(map_item key: (identifier) @property)
(function_definition function: (identifier) @function)
(function_call function: (identifier) @function)
(juxt_function_call function: (identifier) @function)
; After a comment Groovy can split a command into adjacent siblings.
; Keep plugin-specific tools and steps styled like the corresponding calls.
(closure (identifier) @function . [(string) (closure) (boolean_literal)])
(function_call function: (dotted_identifier (identifier) @function .))
(juxt_function_call function: (dotted_identifier (identifier) @function .))

; Highlight directive names only in call position.
([
  (function_call function: (identifier) @keyword)
  (juxt_function_call function: (identifier) @keyword)
  (closure (identifier) @keyword . [(string) (closure) (boolean_literal)])
]
  (#any-of? @keyword
    "pipeline" "agent" "stages" "stage" "steps" "script" "node" "environment"
    "parameters" "options" "tools" "triggers" "when" "input" "parallel"
    "matrix" "axes" "axis" "excludes" "exclude" "post" "always" "changed"
    "fixed" "regression" "aborted" "failure" "success" "unstable" "unsuccessful" "cleanup"
    "branch" "buildingTag" "changelog" "changeset" "changeRequest" "equals" "expression"
    "tag" "triggeredBy" "allOf" "anyOf" "not" "beforeAgent" "beforeInput" "beforeOptions"))

(juxt_function_call
  function: (identifier) @_agent
  args: (argument_list (identifier) @constant.builtin)
  (#eq? @_agent "agent")
  (#any-of? @constant.builtin "any" "none"))

; A comment after `agent any` can attach the next block name to `any`.
(closure
  (identifier) @_agent @keyword .
  (juxt_function_call
    function: (identifier) @constant.builtin
    args: (argument_list (identifier) @keyword)) .
  (closure)
  (#eq? @_agent "agent")
  (#any-of? @constant.builtin "any" "none"))
