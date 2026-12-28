("{" @open "}" @close)
("(" @open ")" @close)
("[" @open "]" @close)

; Match string delimiters while keeping the theme's string color.
([
  (string "'" @open "'" @close)
  (string "\"" @open "\"" @close)
  (string "'''" @open "'''" @close)
  (string "\"\"\"" @open "\"\"\"" @close)
  (string "/" @open "/" @close)
  (string "$/" @open "/$" @close)
] (#set! rainbow.exclude))
