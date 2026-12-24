/* What an error means and how to fix it. Loaded by runner-performance-guard.js the first time a run fails.
   Each rule: error type, message pattern (or null), what it means, how to fix it, code that fails, the same code corrected.
   The first match wins, so patterns come before the plain type. Examples are general: they never hold an exercise's answer. */
(function(){
'use strict';
var PYTHON = [
  ["SyntaxError", /was never closed/, "An opening bracket has no closing bracket.", "Count the brackets on this line and add the missing one.", "print(len(\"cat\")", "print(len(\"cat\"))"],
  ["SyntaxError", /unterminated .*string/, "A string starts with a quote but never ends.", "Close it with the same kind of quote.", "name = \"Ada", "name = \"Ada\""],
  ["SyntaxError", /expected ':'/, "Lines that start a block (if, for, while, def, class) end with a colon.", "Add : at the end of the line.", "if 3 > 2\n    print(\"yes\")", "if 3 > 2:\n    print(\"yes\")"],
  ["SyntaxError", /instead of '='|cannot assign to/, "A single = stores a value. Comparing two values needs ==.", "Use == to compare. To store a value, put the variable name on the left.", "x = 3\nif x = 3:\n    print(\"three\")", "x = 3\nif x == 3:\n    print(\"three\")"],
  ["SyntaxError", /'return' outside function/, "return only works inside a function.", "Indent the line so it belongs to its def, or use print.", "def double(n):\n    result = n * 2\nreturn result", "def double(n):\n    result = n * 2\n    return result"],
  ["SyntaxError", null, "Python could not read this line, so nothing ran.", "Check the line for a missing comma, bracket, quote or colon. If it looks right, check the line above it.", "ages = [31 22, 28]", "ages = [31, 22, 28]"],
  ["TabError", null, "The indentation mixes tabs and spaces.", "Delete the space before each line and indent again with 4 spaces.", "if True:\n    a = 1\n\tb = 2", "if True:\n    a = 1\n    b = 2"],
  ["IndentationError", /expected an indented block/, "The line above ends with a colon, so the next line must be indented.", "Indent the body by 4 spaces. Use pass if it is empty for now.", "for n in [1, 2]:\nprint(n)", "for n in [1, 2]:\n    print(n)"],
  ["IndentationError", null, "This line starts in a different column from the rest of its block.", "Give every line in the same block the same number of spaces.", "total = 1\n  total += 1", "total = 1\ntotal += 1"],
  ["UnboundLocalError", null, "A function that assigns to a name treats it as its own variable, and here it is read before it has a value.", "Pass the value in and return the new one.", "count = 0\ndef add():\n    count += 1\nadd()", "count = 0\ndef add(count):\n    return count + 1\ncount = add(count)"],
  ["NameError", null, "Python does not know this name yet.", "Check the spelling and capital letters, give it a value before this line, or import it. Text needs quotes.", "total = 5\nprint(totl)", "total = 5\nprint(total)"],
  ["ModuleNotFoundError", null, "Python cannot find a module with this name.", "Check the spelling. On your own computer, install it first (for example: uv add numpy).", "import maths", "import math"],
  ["ImportError", null, "The module was found, but it has nothing with this name.", "Check the spelling and capital letters of the name you import.", "from math import squareroot", "from math import sqrt"],
  ["TypeError", /can only concatenate str|must be str, not/, "Text and numbers cannot be joined with +.", "Use an f-string, or convert the number with str().", "age = 31\nprint(\"Age: \" + age)", "age = 31\nprint(f\"Age: {age}\")"],
  ["TypeError", /'NoneType' object is not|and 'NoneType'|'NoneType' and/, "A value here is None. That often comes from a function that has no return, or from a method such as list.sort() that changes the list and gives back None.", "Return a value from the function, or do not store the result of such a method.", "nums = [3, 1, 2]\nnums = nums.sort()\nprint(nums[0])", "nums = [3, 1, 2]\nnums.sort()\nprint(nums[0])"],
  ["TypeError", /missing \d+ required|takes .* positional|unexpected keyword/, "The call does not match the function's parameters.", "Compare the call with the def line and pass exactly the arguments it asks for.", "def area(w, h):\n    return w * h\nprint(area(3))", "def area(w, h):\n    return w * h\nprint(area(3, 4))"],
  ["TypeError", /not callable/, "Round brackets call a function, but this value is not a function.", "Use square brackets to read an item, and do not reuse a function's name for a variable.", "scores = [90, 80]\nprint(scores(0))", "scores = [90, 80]\nprint(scores[0])"],
  ["TypeError", /unhashable/, "Dictionary keys and set items cannot be lists, dicts or sets, because those can change.", "Use a tuple as the key.", "places = {[1, 2]: \"home\"}", "places = {(1, 2): \"home\"}"],
  ["TypeError", /not iterable/, "A loop needs a collection, but this is a single value.", "Loop over a list, a string or range(...).", "for i in 3:\n    print(i)", "for i in range(3):\n    print(i)"],
  ["TypeError", /not subscriptable|indices must be/, "Square brackets were used on a value, or with an index, that does not support them.", "Print type(...) of the value first. Lists need a whole number; dicts need a key.", "nums = [10, 20]\nprint(nums[\"0\"])", "nums = [10, 20]\nprint(nums[0])"],
  ["TypeError", null, "An operation got a value of the wrong type.", "Print type(...) of each value on this line, then convert the wrong one, for example with int() or str().", "print(\"3\" * \"4\")", "print(int(\"3\") * int(\"4\"))"],
  ["ValueError", /invalid literal for int|could not convert string to float/, "This text is not a number, so it cannot be converted.", "Clean the text first, or catch the error for bad input.", "print(int(\"12 kg\"))", "text = \"12 kg\"\nprint(int(text.split()[0]))"],
  ["ValueError", /to unpack/, "The number of names on the left does not match the number of values on the right.", "Use one name for each value, or check the length first.", "a, b = [1, 2, 3]", "a, b, c = [1, 2, 3]"],
  ["ValueError", /truth value of/, "A whole array or column cannot be one True or False.", "Use .any() or .all(). To combine conditions use & and |, with brackets around each one.", "import numpy as np\na = np.array([1, 5])\nif a > 3:\n    print(\"big\")", "import numpy as np\na = np.array([1, 5])\nif (a > 3).any():\n    print(\"big\")"],
  ["ValueError", /matmul|not aligned|core dimension/, "The shapes do not line up: for A @ B, the last size of A must equal the first size of B (or its only size).", "Print both shapes. Then correct the array with the wrong size, or transpose it with .T if its rows and columns are swapped.", "import numpy as np\nX = np.ones((2, 3))\nw = np.ones(2)\nprint(X @ w)", "import numpy as np\nX = np.ones((2, 3))\nw = np.ones(3)\nprint(X @ w)"],
  ["ValueError", /could not be broadcast|cannot reshape|inconsistent numbers of samples/, "The array sizes do not fit together.", "Print each .shape and make the sizes match.", "import numpy as np\nprint(np.ones(3) + np.ones(2))", "import numpy as np\nprint(np.ones(3) + np.ones(3))"],
  ["FrozenInstanceError", null, "Objects of a frozen dataclass cannot be changed after they are created.", "Make a changed copy with dataclasses.replace.", "from dataclasses import dataclass\n@dataclass(frozen=True)\nclass Item:\n    price: int\nitem = Item(5)\nitem.price = 6", "from dataclasses import dataclass, replace\n@dataclass(frozen=True)\nclass Item:\n    price: int\nitem = Item(5)\nitem = replace(item, price=6)"],
  ["JSONDecodeError", null, "This text is not valid JSON.", "Print the text you are parsing. JSON needs double quotes, no comma after the last item, and must not be empty.", "import json\njson.loads(\"{'a': 1}\")", "import json\njson.loads('{\"a\": 1}')"],
  ["UnicodeDecodeError", null, "The file or bytes use a different text encoding.", "Name the right encoding, usually utf-8.", "b\"caf\\xc3\\xa9\".decode(\"ascii\")", "b\"caf\\xc3\\xa9\".decode(\"utf-8\")"],
  ["ValueError", null, "The type is right, but this particular value is not allowed. The message after ValueError says which one.", "Correct the value, or catch the error where bad input is expected.", "[1, 2].index(5)", "nums = [1, 2]\nif 5 in nums:\n    print(nums.index(5))"],
  ["IndexError", null, "The position is past the end. Positions start at 0, so the last one is the length minus 1.", "Check the length first, or loop over the items directly.", "nums = [10, 20]\nprint(nums[2])", "nums = [10, 20]\nprint(nums[1])"],
  ["KeyError", null, "The dictionary (or table) has no key or column with this name.", "Check the spelling, or use .get(key, default) when a key may be missing.", "ages = {\"Ada\": 36}\nprint(ages[\"Bob\"])", "ages = {\"Ada\": 36}\nprint(ages.get(\"Bob\", 0))"],
  ["AttributeError", /'NoneType'/, "The value before the dot is None, so it has no methods or attributes.", "Find where it was set. It may come from a function with no return, or a search that found nothing. Check for None before you use it.", "import re\nm = re.search(\"x\", \"abc\")\nprint(m.group())", "import re\nm = re.search(\"x\", \"abc\")\nif m is not None:\n    print(m.group())"],
  ["AttributeError", null, "This kind of value has no method or attribute with this name.", "Check the spelling, and check type(...) of the value before the dot.", "nums = [1]\nnums.add(2)", "nums = [1]\nnums.append(2)"],
  ["ZeroDivisionError", null, "The number under the division is 0. This often means an empty list, whose length is 0.", "Decide what the answer should be in that case, and handle it before you divide.", "done, total = 0, 0\nprint(done / total)", "done, total = 0, 0\nif total == 0:\n    print(\"nothing to do yet\")\nelse:\n    print(done / total)"],
  ["FileNotFoundError", null, "There is no file at this path.", "Check the name and folder, or handle the missing file.", "open(\"note.txt\")", "from pathlib import Path\npath = Path(\"note.txt\")\nif path.exists():\n    print(path.read_text(encoding=\"utf-8\"))"],
  ["RecursionError", null, "The function keeps calling itself and never stops.", "Add a base case that returns without another call, and make each call move towards it.", "def countdown(n):\n    return countdown(n - 1)\ncountdown(3)", "def countdown(n):\n    if n == 0:\n        return \"done\"\n    return countdown(n - 1)\ncountdown(3)"],
  ["AssertionError", null, "An assert compared two things and they were different.", "Print the real value next to the expected one, then correct the code that produced it.", "assert round(2.5) == 3", "assert round(2.5) == 2   # Python rounds halves to the even number"]
];
var SQL = [
  ["SQL error", /no such column/, "No table in this query has a column with this name.", "Check the spelling, and put text values in single quotes.", "SELECT nme FROM customers;", "SELECT name FROM customers;"],
  ["SQL error", /no such table/, "The database has no table with this name.", "Check the spelling of the table after FROM or JOIN.", "SELECT * FROM customer;", "SELECT * FROM customers;"],
  ["SQL error", /no such function/, "SQLite has no function with this name. Function names differ between databases.", "Check the spelling, or use the SQLite version of the function.", "SELECT LEN(name) FROM customers;", "SELECT LENGTH(name) FROM customers;"],
  ["SQL error", /ambiguous column/, "Two joined tables both have this column.", "Write the table name before the column.", "SELECT id FROM customers c JOIN orders o ON o.customer_id = c.id;", "SELECT c.id FROM customers c JOIN orders o ON o.customer_id = c.id;"],
  ["SQL error", /misuse of aggregate/, "COUNT, SUM and AVG cannot be used in WHERE, because WHERE runs before the groups are made.", "Move that condition to HAVING, after GROUP BY.", "SELECT country FROM customers WHERE COUNT(*) > 1 GROUP BY country;", "SELECT country FROM customers GROUP BY country HAVING COUNT(*) > 1;"],
  ["SQL error", /UNIQUE constraint/, "A row with this key already exists, and the column allows each value only once.", "Use a new value, or UPDATE the existing row.", "INSERT INTO students VALUES (1, 'Mia', 21);", "INSERT INTO students VALUES (4, 'Mia', 21);"],
  ["SQL error", /already exists/, "The database already has a table with this name.", "Pick another name, or add IF NOT EXISTS.", "CREATE TABLE t (id INTEGER); CREATE TABLE t (id INTEGER);", "CREATE TABLE IF NOT EXISTS t (id INTEGER); CREATE TABLE IF NOT EXISTS t (id INTEGER);"],
  ["SQL error", /syntax error|incomplete input|unrecognized token/, "SQLite could not read the query near the word in the message.", "Look just before that word for a missing comma, bracket or quote, or clauses in the wrong order (SELECT, FROM, WHERE, GROUP BY, HAVING, ORDER BY, LIMIT).", "SELECT name age country FROM customers;", "SELECT name, age, country FROM customers;"]
];
var JAVASCRIPT = [
  ["ReferenceError", null, "JavaScript does not know this name yet.", "Check the spelling and capital letters, or declare it with const or let before this line.", "const total = 5;\nconsole.log(totl);", "const total = 5;\nconsole.log(total);"],
  ["TypeError", /not a function/, "This value is being called like a function, but it is not one.", "Check the method's spelling and the type of the value before the dot.", "[1].push2(2);", "[1].push(2);"],
  ["TypeError", /of undefined|of null|undefined \(|null \(/, "The value before the dot is undefined or null.", "Check that it exists first, or read it with ?.", "const user = {};\nconsole.log(user.address.city);", "const user = {};\nconsole.log(user.address?.city);"],
  ["TypeError", /constant variable/, "A const cannot be given a new value.", "Declare it with let if it needs to change.", "const n = 1;\nn = 2;", "let n = 1;\nn = 2;"],
  ["SyntaxError", null, "JavaScript could not read the code, so nothing ran.", "Check for a missing bracket, quote or comma.", "console.log(\"hi\";", "console.log(\"hi\");"]
];
var CPP = [
  ["missing semicolon", /expected ';'/, "A statement in C++ ends with a semicolon.", "Add ; at the end of the line in the message.", "int x = 5\nstd::cout << x;", "int x = 5;\nstd::cout << x;"],
  ["missing bracket", /expected '[)}\]]'|expected unqualified-id|extraneous closing brace/, "An opening bracket has no partner, or there is one closing bracket too many.", "Count the brackets around the line in the message and add or remove one.", "if (x > 3 {\n    x = 0;\n}", "if (x > 3) {\n    x = 0;\n}"],
  ["missing header", /file not found/, "The compiler cannot find this header.", "Check the spelling. Standard C++ headers have no .h, for example <iostream> and <vector>.", "#include <iostream.h>", "#include <iostream>"],
  ["missing std:: or #include", /(?:use of undeclared identifier|unknown type name|no template named) '(?:cout|cin|cerr|endl|string|vector|map|set|unordered_map|unordered_set|pair|queue|stack|priority_queue|deque|list|sort|max|min|swap|move|unique_ptr|shared_ptr|make_unique|make_shared|getline|to_string|array|function|optional|tuple)'/, "Names from the standard library live in std, and each one needs its header.", "Write std:: before the name and include its header at the top.", "#include <iostream>\nint main() { cout << \"hi\"; }", "#include <iostream>\nint main() { std::cout << \"hi\"; }"],
  ["missing #include", /no member named '\w+' in namespace 'std'|implicit instantiation of undefined template/, "This part of the standard library was not included.", "Add its header at the top, for example <vector>, <string>, <map>, <sstream> or <algorithm>.", "#include <iostream>\nint main() { std::list<int> items; }", "#include <iostream>\n#include <list>\nint main() { std::list<int> items; }"],
  ["unknown name", /use of undeclared identifier|unknown type name/, "The compiler does not know this name at this point.", "Check the spelling and capital letters, and declare it above the line that uses it.", "int total = 5;\nreturn totl;", "int total = 5;\nreturn total;"],
  ["wrong member", /no member named/, "This type has no member with this name.", "Check the spelling and the type of the object before the dot.", "std::vector<int> v;\nv.add(3);", "std::vector<int> v;\nv.push_back(3);"],
  ["changing a const", /const-qualified|not assignable.*const|drops 'const'|discards qualifiers/, "A const value cannot be changed after it is made.", "Remove const if it needs to change, or store the result in a new variable.", "const int n = 1;\nn = 2;", "int n = 1;\nn = 2;"],
  ["using a deleted copy", /deleted (?:constructor|function|copy)|implicitly.deleted|explicitly deleted/, "This object cannot be copied. A unique_ptr, for example, has exactly one owner.", "Pass it by reference, or hand it over with std::move.", "auto a = std::make_unique<int>(1);\nauto b = a;", "auto a = std::make_unique<int>(1);\nauto b = std::move(a);"],
  ["wrong arguments", /no matching (?:member )?function|too (?:few|many) arguments|no matching constructor/, "No version of this function accepts these arguments.", "Compare the number and types of the arguments with the function's declaration.", "int add(int a, int b) { return a + b; }\nint x = add(1);", "int add(int a, int b) { return a + b; }\nint x = add(1, 2);"],
  ["wrong type", /cannot initialize|no viable conversion|incompatible|invalid operands/, "A value of one type was used where a different type is needed.", "Change the variable's type, or convert the value, for example with std::stoi or std::to_string.", "int n = \"5\";", "int n = std::stoi(\"5\");"],
  ["defined twice", /redefinition of/, "The same name is defined twice in one place.", "Rename one of them, or remove the second type name to assign instead.", "int x = 1;\nint x = 2;", "int x = 1;\nx = 2;"],
  ["missing function body", /undefined symbol|undefined reference/, "A function was declared and called, but its body was never written.", "Write the function's body, and check that its name and parameters match the declaration.", "int twice(int n);\nint main() { return twice(2); }", "int twice(int n) { return n * 2; }\nint main() { return twice(2); }"],
  ["uncaught exception", /exception was thrown and never caught/, "The code threw an exception, for example .at() with a position that does not exist, and nothing caught it.", "Check the value first, or put the call inside try and handle the problem in catch.", "std::vector<int> v = {1, 2};\nstd::cout << v.at(5);", "std::vector<int> v = {1, 2};\nif (v.size() > 5) std::cout << v.at(5);"],
  ["division by zero", /divide by zero/, "A whole number was divided by zero, so the program stopped.", "Check that the divisor is not 0 first.", "int people = 0;\nstd::cout << 10 / people;", "int people = 0;\nif (people != 0) std::cout << 10 / people;"],
  ["endless recursion", /call stack|out of bounds/, "The program used more memory than it has. This is usually a function that calls itself and never stops.", "Add a condition near the top of the function that returns without calling it again.", "int sum(int n) { return n + sum(n - 1); }\nint main() { std::cout << sum(3); }", "int sum(int n) { if (n == 0) return 0; return n + sum(n - 1); }\nint main() { std::cout << sum(3); }"]
];
var STOPPED = ["stopped", /stopped after/i, "The code ran for too long. This is usually a loop whose condition never becomes false, or a function that keeps calling itself.", "Check that something inside the loop changes the condition, and that a function which calls itself has a case that returns without calling again.", "", ""];
var RULES = { python: PYTHON, javascript: JAVASCRIPT, sql: SQL, cpp: CPP };

function parts(lang, text, source){
  var type = '', at = '', lines = text.split('\n'), code = String(source || '').split('\n'), m;
  if (lang === 'python'){
    lines.forEach(function(l){ m = l.match(/^(?:[\w.]+\.)?(\w*(?:Error|Exception))(?::|$)/); if (m) type = m[1]; });
    lines.forEach(function(l){ m = l.match(/^\s*File "<[^>"]*>", line (\d+)/); if (m && +m[1] <= code.length) at = m[1]; });
  } else if (lang === 'javascript'){
    lines.some(function(l){ m = l.match(/^\s*(?:Uncaught )?(\w*Error)\b/); if (m) type = m[1]; return !!m; });
  } else if (lang === 'cpp'){
    lines.some(function(l){ m = l.match(/:(\d+):\d+: (?:fatal )?error:/); if (m) at = m[1]; return !!m; });
  }
  if (at && code[at - 1] && code[at - 1].trim()) at += ': ' + code[at - 1].trim();
  return { type: type, at: at };
}
function find(lang, text, source){
  if (STOPPED[1].test(text)) return { rule: STOPPED, at: '' };
  var p = parts(lang, text, source), first = lang === 'cpp' ? (text.match(/[^\n]*(?:error:|undefined symbol|undefined reference)[^\n]*/) || text.match(/[^\n]*(?:never caught|divide by zero|call stack|out of bounds)[^\n]*/) || [''])[0] : text;
  var typed = lang === 'python' || lang === 'javascript';
  var rule = (RULES[lang] || []).filter(function(r){ return (!typed || r[0] === p.type) && (!r[1] || r[1].test(first)); })[0];
  return rule ? { rule: rule, at: p.at } : null;
}
function indent(s){ return s.split('\n').map(function(l){ return '    ' + l; }).join('\n'); }
function text(lang, error, source){
  var f = find(lang, String(error || ''), source); if (!f) return '';
  var r = f.rule;
  return '\n\nHow to fix it: ' + r[0] + (f.at ? '\nLook at line ' + f.at : '') + '\nWhat it means: ' + r[2] + '\nFix: ' + r[3] +
    (r[4] ? '\n\nA small example of the same mistake\nBefore:\n' + indent(r[4]) + '\nAfter:\n' + indent(r[5]) : '');
}
window.CSAIErrorHelp = { text: text, rules: RULES };
})();
