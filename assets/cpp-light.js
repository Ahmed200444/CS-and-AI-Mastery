/* The light C++ runner starts at once but forgives mistakes that real C++ rejects, and prints some numbers differently.
   understands(code): true only for simple programs that are certainly valid. Everything else goes to the real compiler,
   which reports the mistake. prepare(JSCPP): corrects division and the printing of decimal numbers. */
(function () {
'use strict';

var TYPES = words('int double float char bool long short unsigned signed void');
var RESERVED = words('alignas alignof and asm auto bitand bitor break case catch class compl concept const const_cast consteval constexpr constinit continue decltype default delete do dynamic_cast else enum explicit export extern for friend goto if inline mutable namespace new noexcept not nullptr operator or private protected public register reinterpret_cast requires return sizeof static static_assert static_cast struct switch template this thread_local throw try typedef typeid typename union using virtual volatile wchar_t while xor');
// Names a header adds. The first group needs "using namespace std".
var STD = { iostream: 'cout cin endl fixed', iomanip: 'setw setprecision setfill fixed' };
var C = {
  cmath: 'sqrt pow abs fabs floor ceil round sin cos tan asin acos atan atan2 exp log log10 fmod', cstdlib: 'abs rand srand RAND_MAX atoi atof',
  ctime: 'time', climits: 'INT_MAX INT_MIN CHAR_MAX CHAR_MIN LONG_MAX LONG_MIN UINT_MAX SHRT_MAX SHRT_MIN',
  cctype: 'isdigit isalpha isalnum isspace isupper islower ispunct tolower toupper', cstring: 'strlen strcpy strcmp strcat strncpy strncmp', cstdio: 'printf scanf putchar getchar puts'
};
var C_HEADERS = { 'math.h': 'cmath', 'stdlib.h': 'cstdlib', 'time.h': 'ctime', 'limits.h': 'climits', 'ctype.h': 'cctype', 'string.h': 'cstring', 'stdio.h': 'cstdio' };

function words(text) { var set = Object.create(null); text.split(' ').forEach(function (word) { set[word] = true; }); return set; }
function stop() { throw new Error('needs the compiler'); }

function check(code) {
  var known = Object.create(null), usesStd = false, std = Object.create(null);
  code = code.replace(/"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])+'|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, function (t) { return t[0] === '/' ? ' ' : t[0] === '"' ? '""' : "'c'" + (/^'(?:\\.|[^\\])'$/.test(t) ? '' : '@'); });
  code = code.replace(/^[ \t]*#[^\n]*/gm, function (line) {
    var m = /^\s*#\s*include\s*<([\w.]+)>\s*$/.exec(line), name = m && (C_HEADERS[m[1]] || m[1]);
    if (!m || !(STD[name] || C[name])) stop();
    (STD[name] || '').split(' ').forEach(function (n) { std[n] = true; });
    (C[name] || '').split(' ').forEach(function (n) { known[n] = true; });
    return '';
  });
  var tokens = code.match(/""|'c'@?|[A-Za-z_]\w*|\.?\d[\w.]*|<<=?|>>=?|\+\+|--|&&|\|\||[-+*\/%=!<>&|^]=|[^\s]/g) || [], at = 0;
  var scopes = [Object.create(null)], functions = Object.create(null), loops = 0, breakable = 0;

  function peek(n) { return tokens[at + (n || 0)]; }
  function next() { if (at >= tokens.length) stop(); return tokens[at++]; }
  function need(token) { if (next() !== token) stop(); }
  function isName(token) { return /^[A-Za-z_]/.test(token || ''); }
  function isType(token) { return token === 'const' || !!TYPES[token]; }
  function scoped(work) { scopes.push(Object.create(null)); work(); scopes.pop(); }
  function find(name) { for (var i = scopes.length - 1; i >= 0; i--) if (scopes[i][name]) return scopes[i][name]; return null; }
  function declare(name, info) {
    var scope = scopes[scopes.length - 1];
    if (!isName(name) || RESERVED[name] || TYPES[name] || scope[name] || (scopes.length === 1 && functions[name])) stop();
    scope[name] = info;
  }
  function type() {
    var info = { constant: false, words: [] };
    while (isType(peek())) { var word = next(); if (word === 'const') info.constant = true; else info.words.push(word); }
    if (!info.words.length || !/^(int|double|float|char|bool|void|short|((unsigned|signed) )?(int|char|short|long( long)?)( int)?|unsigned|long double)$/.test(info.words.join(' '))) stop();
    return info;
  }

  // Checks the names in an expression up to one of the closing tokens, which is not consumed.
  function expression(end) {
    var depth = 0, first = at;
    for (;;) {
      var t = peek(), before = at > first ? tokens[at - 1] : '', after = peek(1);
      if (t === undefined) stop();
      if (!depth && end.indexOf(t) >= 0) { if (at === first && end !== ';' && end !== ')') stop(); return; }
      // Two values next to each other are a mistake, usually a missing semicolon. A cast such as (int) x is fine.
      if (/^["'\w.]/.test(t) && /["'\w)\]}]$/.test(before) && before !== 'sizeof' && !(before === ')' && TYPES[tokens[at - 2]])) stop();
      if (t === '(' || t === '[' || t === '{') depth++;
      else if (t === ')' || t === ']' || t === '}') { if (--depth < 0) stop(); }
      else if (t === ';' || t === "'c'@" || t === '.' || t === '->' || t === ':' && end !== ':' && tokens.slice(first, at).indexOf('?') < 0) stop();
      else if (t === '""') { if (/^[-+*\/%[]$/.test(before) || /^[-+*\/%[]$/.test(after)) stop(); }
      else if (/^\.?\d/.test(t)) { if (!/^(0|[1-9]\d*)([uU]?[lL]{0,2})$|^(\d+\.\d*|\.\d+)([eE]\d+)?[fF]?$|^\d+[eE]\d+$/.test(t) ) stop(); }
      else if (isName(t)) {
        if (t !== 'true' && t !== 'false' && t !== 'sizeof' && !TYPES[t]) {
          var variable = find(t);
          if (RESERVED[t]) stop();
          if (variable) {
            if (variable.constant && (/^([-+*\/%&|^]|<<|>>)?=$|^\+\+$|^--$/.test(after) || before === '++' || before === '--' || after === '[' || before === '&')) stop();
            if (after === '(') stop();
          } else if (functions[t]) { if (after !== '(') stop(); }
          else if (!known[t] && !(usesStd && std[t])) stop();
        }
      }
      at++;
    }
  }

  function variables(info, name, end) {
    for (;;) {
      if (info.words[0] === 'void') stop();
      declare(name, { constant: info.constant });
      var size = null;
      if (peek() === '[') { next(); size = peek(); expression(']'); need(']'); if (tokens[at - 2] !== size) size = 'many'; }
      if (peek() === '[') stop();
      if (peek() === '=') {
        next();
        if (peek() === '{') {
          var from = at, items = 1; next();
          if (size === null || peek() === '}') stop();
          expression('}'); need('}');
          tokens.slice(from + 1, at - 1).forEach(function (t) { if (t === ',') items++; if (t === '{' || t === '(') stop(); });
          // The light runner leaves missing values empty, and accepts too many.
          if (!/^\d+$/.test(size) || Number(size) !== items) stop();
        } else expression(',' + end);
      } else if (info.constant || info.reference) stop();
      if (peek() !== ',') return;
      next(); info.reference = false;
      while (peek() === '*' || peek() === '&') info.reference = next() === '&';
      name = next();
    }
  }
  function declarator(info) { info.reference = false; while (peek() === '*' || peek() === '&') info.reference = next() === '&'; return next(); }

  function statement() {
    var t = peek();
    if (t === '{') { next(); scoped(function () { while (peek() !== '}') statement(); }); next(); return; }
    if (t === 'if' || t === 'while') {
      next(); need('('); if (peek() === ')' || isType(peek())) stop(); expression(')'); need(')');
      if (t === 'while') { body(); return; }
      scoped(statement); if (peek() === 'else') { next(); scoped(statement); } return;
    }
    if (t === 'do') { next(); body(); need('while'); need('('); if (peek() === ')') stop(); expression(')'); need(')'); need(';'); return; }
    if (t === 'for') {
      next(); need('(');
      scoped(function () { if (isType(peek())) { var info = type(); variables(info, declarator(info), ';'); } else expression(';'); need(';'); expression(';'); need(';'); expression(')'); need(')'); body(); });
      return;
    }
    if (t === 'break' || t === 'continue') { next(); if (!(t === 'break' ? breakable : loops)) stop(); need(';'); return; }
    if (t === 'return') { next(); if ((peek() === ';') !== returnsNothing) stop(); expression(';'); need(';'); return; }
    if (t === 'switch') {
      next(); need('('); if (peek() === ')') stop(); expression(')'); need(')'); need('{'); breakable++;
      scoped(function () { var seen = Object.create(null); while (peek() !== '}') {
        if (peek() === 'case' || peek() === 'default') { var from = at; if (next() === 'case') expression(':'); var label = tokens.slice(from, at).join(' '); need(':'); if (seen[label] || label === "case 'c'" || label === "case 'c'@") stop(); seen[label] = true; }
        else if (isType(peek())) stop(); else statement();
      } });
      next(); breakable--; return;
    }
    if (isType(t)) { if (peek(1) === '(') stop(); var info = type(); variables(info, declarator(info), ';'); need(';'); return; }
    expression(';'); need(';');
  }
  function body() { loops++; breakable++; scoped(statement); loops--; breakable--; }

  var returnsNothing = false;
  while (at < tokens.length) {
    if (peek() === 'using') { next(); need('namespace'); need('std'); need(';'); usesStd = true; continue; }
    var info = type(), name = declarator(info);
    if (peek() !== '(') { variables(info, name, ';'); need(';'); continue; }
    next();
    if (scopes[0][name] || RESERVED[name] || !isName(name) || known[name] || std[name] || name === 'main' && info.words.join(' ') !== 'int') stop();
    scoped(function () {
      while (peek() !== ')') {
        var given = type(), label = declarator(given);
        if (label === ',' || label === ')') at--; else declare(label, { constant: given.constant });
        if (peek() === '[') { next(); if (peek() !== ']') next(); need(']'); }
        if (peek() === ',') { next(); if (peek() === ')') stop(); } else if (peek() !== ')') stop();
      }
      next();
      if (peek() === ';') { next(); if (functions[name]) stop(); functions[name] = 'declared'; return; }
      need('{');
      if (functions[name] === 'written') stop();
      functions[name] = 'written'; returnsNothing = info.words[0] === 'void' && tokens[at] !== undefined;
      while (peek() !== '}') statement();
      next();
    });
  }
  if (functions.main !== 'written') stop();
  Object.keys(functions).forEach(function (n) { if (functions[n] !== 'written') stop(); });
}

// Rounds v * 10^places to a whole number, ties to even, from the exact value.
function scaled(v, places) {
  var m = /^(\d)\.(\d+)e([+-]\d+)$/.exec(v.toExponential(100)), n = BigInt(m[1] + m[2]), shift = Number(m[3]) - 100 + places;
  if (shift >= 0) return n * BigInt(10) ** BigInt(shift);
  var d = BigInt(10) ** BigInt(-shift), q = n / d, twice = (n % d) * BigInt(2);
  return twice > d || (twice === d && q % BigInt(2) === BigInt(1)) ? q + BigInt(1) : q;
}
function fixedText(v, places) { var t = String(scaled(v, places)).padStart(places + 1, '0'); return places ? t.slice(0, -places) + '.' + t.slice(-places) : t; }
function strip(t) { return t.indexOf('.') < 0 ? t : t.replace(/\.?0+$/, ''); }
// How std::cout prints a decimal number: 6 significant digits unless setprecision or fixed says otherwise.
function decimal(v, precision, fixed) {
  var sign = v < 0 || Object.is(v, -0) ? '-' : ''; v = Math.abs(v);
  if (v === Infinity) return sign + 'inf';
  if (fixed) return sign + fixedText(v, precision);
  if (!v) return sign + '0';
  var p = Math.max(1, precision), x = Number(v.toExponential(100).split('e')[1]), digits = String(scaled(v, p - 1 - x));
  if (digits.length > p) { x++; digits = digits.slice(0, p); }
  if (x >= -4 && x < p) return sign + strip(fixedText(v, p - 1 - x));
  return sign + strip(digits[0] + (p > 1 ? '.' + digits.slice(1) : '')) + 'e' + (x < 0 ? '-' : '+') + String(Math.abs(x)).padStart(2, '0');
}

function correct(rt) {
  Object.keys(rt.types).forEach(function (name) {
    var h = rt.types[name].handlers; if (!h) return;
    ['o(/)', 'o(%)'].forEach(function (op) {
      var old = h[op] && h[op].default; if (!old || old.csai) return;
      h[op].default = function (rt, l, r) {
        if (!rt.isNumericType(l) || !rt.isNumericType(r) || !rt.isIntegerType(l.t) || !rt.isIntegerType(r.t)) return old(rt, l, r);
        if (!Number(r.v)) throw new Error('divide by zero');
        return op === 'o(%)' ? old(rt, l, r) : rt.val(rt.promoteNumeric(l.t, r.t), Math.trunc(Number(l.v) / Number(r.v)));
      };
      h[op].default.csai = true;
      var short = op.slice(0, 3) + '=)';
      if (h[short] && h['o(=)']) h[short].default = function (rt, l, r) { return h['o(=)'].default(rt, l, h[op].default(rt, l, r)); };
    });
    var out = h['o(<<)'] && h['o(<<)'].default; if (!out || out.csai || name.indexOf('ostream') < 0) return;
    h['o(<<)'].default = function (rt, stream, item) {
      if (!rt.isPrimitiveType(item.t) || !rt.isNumericType(item)) return out(rt, stream, item);
      if (Number.isNaN(Number(item.v))) throw new Error('This value was never set.');
      if (!rt.isFloatType(item)) return out(rt, stream, item);
      var m = stream.manipulators, on = m ? m.active : {}, text = decimal(item.v, on.setprecision ? m.config.setprecision : 6, on.fixed);
      if (on.setw) { text = text.padStart(m.config.setw, on.setfill ? m.config.setfill : ' '); delete on.setw; }
      stream.v.ostream.write(text); return stream;
    };
    h['o(<<)'].default.csai = true;
  });
}

window.CSAICppLight = {
  understands: function (code) { try { check(String(code)); return true; } catch (e) { return false; } },
  prepare: function (JSCPP) {
    Object.keys(JSCPP.includes).forEach(function (name) {
      var header = JSCPP.includes[name], load = header.load; if (load.csai) return;
      header.load = function (rt) { load.call(header, rt); correct(rt); }; header.load.csai = true;
    });
  }
};
})();
