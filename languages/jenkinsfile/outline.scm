(pipeline "pipeline" @name) @item

([
  (function_call function: (identifier) @context args: (argument_list (string) @name))
  (juxt_function_call function: (identifier) @context args: (argument_list (string) @name))
] @item
  (#eq? @context "stage"))

(function_definition function: (identifier) @name) @item
