(string) @string
(interpolation "{" "}") @interpolation

; Line comments include the cursor at the end of the line.
((comment) @comment.inclusive (#match? @comment.inclusive "^//"))
((comment) @comment (#not-match? @comment "^//"))
(shebang) @comment.inclusive
(groovy_doc) @comment
