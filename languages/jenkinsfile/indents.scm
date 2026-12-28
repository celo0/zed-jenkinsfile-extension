(closure "{" @start "}" @end) @indent
(list "[" @start "]" @end) @indent
(map "[" @start "]" @end) @indent
(argument_list "(" @start ")" @end) @indent
(parameter_list "(" @start ")" @end) @indent
(parenthesized_expression "(" @start ")" @end) @indent

; Align sibling labels and indent the statements after each colon.
(switch_block "{" @start "}" @end) @indent
(switch_block (case ":" @start) "}" @end) @indent
(switch_block (case) (case) @outdent)
