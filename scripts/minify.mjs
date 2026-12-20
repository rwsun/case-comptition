// A small, dependency-free minifier for the single-file builds (Vercel installs no dev tools, so no esbuild).
// It only removes things that can't change behaviour: comments, the indentation at the start of code lines,
// blank lines, and the indentation inside HTML template text. Newlines are kept, so no two tokens can merge
// and automatic semicolon insertion is unaffected. The build checks that the result still parses.

const REGEX_BEFORE = new Set("(,=:[!&|?{};+-*%<>~^".split(""));
const REGEX_WORDS = new Set(["return", "typeof", "case", "do", "else", "in", "of", "new", "delete", "void", "throw", "yield", "await", "instanceof"]);

export function minifyJs(src) {
  let out = "", i = 0, lineStart = true, lastSig = "", lastWord = "";
  const stack = []; // open template literals: each entry is the brace depth of its current ${ … }
  let depth = 0;
  const emit = s => { out += s; };
  const code = ch => { // one code character: drop indentation at line starts and blank lines
    if (ch === "\n") { if (!lineStart) emit("\n"); lineStart = true; return; }
    if (lineStart && (ch === " " || ch === "\t" || ch === "\r")) return;
    lineStart = false; emit(ch);
  };
  const sig = s => { lastSig = s.at(-1); };
  function template() { // at a backtick; scans template text until the closing backtick or a ${
    let text = "`"; i++;
    while (i < src.length) {
      const ch = src[i];
      if (ch === "\\") { text += ch + src[i + 1]; i += 2; continue; }
      if (ch === "`") { text += "`"; i++; flushTemplate(text); sig("`"); return; }
      if (ch === "$" && src[i + 1] === "{") { text += "${"; i += 2; flushTemplate(text); stack.push(depth); depth = 0; sig("{"); return; }
      text += ch; i++;
    }
    throw new Error("Unterminated template literal");
  }
  // HTML template text: indentation after a newline is insignificant to the browser. Other text is kept.
  const flushTemplate = text => { emit(/[<>]/.test(text) ? text.replace(/\n[ \t]+/g, "\n") : text); lineStart = false; };
  while (i < src.length) {
    const ch = src[i], nx = src[i + 1];
    if (ch === "/" && nx === "/") { while (i < src.length && src[i] !== "\n") i++; continue; }
    if (ch === "/" && nx === "*") {
      const end = src.indexOf("*/", i + 2); if (end < 0) throw new Error("Unterminated comment");
      const body = src.slice(i, end + 2); i = end + 2;
      if (body.includes("\n")) code("\n"); else if (!lineStart) emit(" ");
      continue;
    }
    if (ch === "'" || ch === '"') {
      let j = i + 1; while (j < src.length && src[j] !== ch) { if (src[j] === "\\") j++; if (src[j] === "\n") throw new Error("Newline in string"); j++; }
      if (lineStart) lineStart = false;
      emit(src.slice(i, j + 1)); i = j + 1; sig(ch); lastWord = ""; continue;
    }
    if (ch === "`") { if (lineStart) lineStart = false; template(); lastWord = ""; continue; }
    if (ch === "}" && stack.length && depth === 0) { // end of a ${ … } inside a template: back to template text
      depth = stack.pop(); emit("}"); i++;
      // continue the template text after the ${}
      let text = "";
      while (i < src.length) {
        const c = src[i];
        if (c === "\\") { text += c + src[i + 1]; i += 2; continue; }
        if (c === "`") { text += "`"; i++; flushTemplate(text); sig("`"); text = null; break; }
        if (c === "$" && src[i + 1] === "{") { text += "${"; i += 2; flushTemplate(text); stack.push(depth); depth = 0; sig("{"); text = null; break; }
        text += c; i++;
      }
      if (text !== null) throw new Error("Unterminated template literal");
      lastWord = ""; continue;
    }
    if (ch === "/" && (REGEX_BEFORE.has(lastSig) || lastSig === "" || REGEX_WORDS.has(lastWord))) { // regex literal
      let j = i + 1, cls = false;
      while (j < src.length) { const c = src[j]; if (c === "\\") { j += 2; continue; } if (c === "\n") throw new Error("Newline in regex"); if (c === "[") cls = true; else if (c === "]") cls = false; else if (c === "/" && !cls) break; j++; }
      j++; while (/[a-z]/i.test(src[j] || "")) j++;
      if (lineStart) lineStart = false;
      emit(src.slice(i, j)); i = j; sig("/x"); lastWord = ""; continue;
    }
    if (ch === "{") depth++;
    if (ch === "}") depth--;
    if (/[A-Za-z_$0-9]/.test(ch)) { let j = i; while (/[A-Za-z_$0-9]/.test(src[j] || "")) j++; const w = src.slice(i, j); for (const c of w) code(c); i = j; lastWord = w; lastSig = "a"; continue; }
    code(ch); i++;
    if (!/\s/.test(ch)) { lastSig = ch; lastWord = ""; }
  }
  if (stack.length) throw new Error("Unclosed template expression");
  return out;
}

export const minifyCss = css => css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\n\s+/g, "\n").replace(/\n{2,}/g, "\n").trim() + "\n";
