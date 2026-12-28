; Keep each shell script in its own Bash tree. Interpolations and escapes
; stay in Groovy, even when they split a script into multiple fragments.
; Both sh('...') and sh '...' have function and args fields.
([
  (_
    function: (identifier) @_step
    args: (argument_list
      (string (string_content) @injection.content) @injection.host))

  ; After comments the parser can split sh and its argument into siblings.
  (closure
    (identifier) @_step .
    (string (string_content) @injection.content) @injection.host)
  (source_file
    (identifier) @_step .
    (string (string_content) @injection.content) @injection.host)
]
  (#eq? @_step "sh")
  (#set! injection.language "bash"))

; In sh(label: '...', script: '...') only script contains shell code.
(_
  function: (identifier) @_step
  args: (argument_list
    (map_item
      key: (identifier) @_key
      value: (string (string_content) @injection.content) @injection.host))
  (#eq? @_step "sh")
  (#eq? @_key "script")
  (#set! injection.language "bash"))
