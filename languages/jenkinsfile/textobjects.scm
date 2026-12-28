(function_definition
  body: (closure "{" (_)* @function.inside "}")) @function.around

; Treat stages as functions for Vim motions and selections.
((function_call
   function: (identifier)
   args: (argument_list (closure "{" (_)* @function.inside "}"))) @function.around
  (#match? @function.around "^stage\\b"))

(comment)+ @comment.around
(groovy_doc) @comment.around
