// Use the bundled Groovy lexer without evaluating the Jenkinsfile.
// ANTLRInputStream offsets match JavaScript's UTF-16 string indices.
import groovy.json.JsonOutput
import groovy.json.JsonSlurper
import groovyjarjarantlr4.v4.runtime.ANTLRInputStream
import org.apache.groovy.parser.antlr4.GroovyLangLexer

def inspectBuffer(text, padding = null) {
    def lexer = new GroovyLangLexer(new ANTLRInputStream(text))
    def spans = []
    int depth = 0, start = 0
    def previous, call
    int parens = 0
    for (token in lexer.allTokens) {
        // CodeNarc can leave arguments at column zero. Only fill missing
        // indentation in standalone calls, outside comments and GStrings.
        if (padding != null && depth == 0) {
            if (token.type == GroovyLangLexer.NL) {
                // Groovy also classifies comments as NL. Align their start
                // without interpreting any delimiters in the comment.
                if (parens == 1 && token.charPositionInLine == 0 && token.text.startsWith('/')) {
                    padding << [token.startIndex, call.charPositionInLine, false]
                }
                continue
            }
            if (parens == 0 && token.text == '(' && previous?.text in ['sh', 'withCredentials']
                    && previous.line == token.line
                    && text.substring(previous.startIndex - previous.charPositionInLine, previous.startIndex).isBlank()) {
                call = previous
                parens = 1
            } else if (parens > 0) {
                if (parens == 1 && token.charPositionInLine == 0) {
                    def closing = token.text == ')' || (call.text == 'withCredentials' && token.text == ']')
                    if (closing || previous.text in ['(', '[', ',']) {
                        padding << [token.startIndex, call.charPositionInLine, closing]
                    }
                }
                if (token.text == '(') parens++
                if (token.text == ')') parens--
            }
            previous = token
        }
        if (token.type == GroovyLangLexer.GStringBegin) {
            if (depth++ == 0) start = token.startIndex
        } else if (token.type == GroovyLangLexer.GStringEnd) {
            if (--depth == 0) spans << [start, token.stopIndex + 1]
        } else if (depth == 0 && token.type == GroovyLangLexer.StringLiteral) {
            spans << [token.startIndex, token.stopIndex + 1]
        }
    }
    if (depth != 0) throw new IllegalArgumentException('Unclosed Groovy string')
    return spans
}
def (source, formatted) = new JsonSlurper().parse(System.in, 'UTF-8')
def padding = []
print JsonOutput.toJson([inspectBuffer(source), inspectBuffer(formatted, padding), padding])
