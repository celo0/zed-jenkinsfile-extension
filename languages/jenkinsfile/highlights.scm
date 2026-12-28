[(comment) (shebang)] @comment
(groovy_doc) @comment.doc
(annotation) @attribute

[
  "pipeline" "def" "import" "package" "class" "extends" "as" "instanceof"
  "if" "else" "for" "in" "while" "switch" "case" "default" "return"
  "try" "catch" "finally" "assert" "final" "static" "private" "public"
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
  "+" "-" "*" "/" "%" "<<" ">>" "?." "?:" "*." ".."
] @operator

(identifier) @variable
((identifier) @constant (#match? @constant "^[A-Z][A-Z0-9_]+$"))
((identifier) @variable.special
  (#any-of? @variable.special "env" "params" "currentBuild" "scm"))
(map_item key: (identifier) @property)
(function_definition function: (identifier) @function)
(function_call function: (identifier) @function)
(juxt_function_call function: (identifier) @function)
(function_call function: (dotted_identifier (identifier) @function .))
(juxt_function_call function: (dotted_identifier (identifier) @function .))

; Highlight directive names only in call position.
([
  (function_call function: (identifier) @keyword)
  (juxt_function_call function: (identifier) @keyword)
]
  (#any-of? @keyword
    "pipeline" "agent" "stages" "stage" "steps" "script" "node" "environment"
    "parameters" "options" "tools" "triggers" "when" "input" "parallel"
    "matrix" "axes" "axis" "excludes" "exclude" "post" "always" "changed"
    "fixed" "regression" "aborted" "failure" "success" "unstable" "unsuccessful" "cleanup"))

(juxt_function_call
  function: (identifier) @_agent
  args: (argument_list (identifier) @constant.builtin)
  (#eq? @_agent "agent")
  (#any-of? @constant.builtin "any" "none"))
