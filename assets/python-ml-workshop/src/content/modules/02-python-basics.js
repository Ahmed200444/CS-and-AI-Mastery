// Workshop module content: plain text only. Code blocks mirror python/snippets/<snippet>.py and outputs are captured by python/run_all.py.
export default {
  id: 'python-basics',
  title: 'Python basics: values, collections, loops, functions',
  minutes: 15,
  summary: 'The four ideas every later slide uses: typed values, lists and dictionaries, loops and functions.',
  objectives: [
    'Name the four basic types (int, float, str, bool) and convert between them.',
    'Store several values in a list and look values up by position or by key in a dictionary.',
    'Write a loop that accumulates a result and a function with a default argument.',
    'Read a CSV file row by row and count the days that match a rule.',
  ],
  blocks: [
    {
      type: 'text',
      id: 'values-types',
      title: 'Values and their types',
      body: `Every value in Python has a **type**. A whole number is an \`int\`, a number with a decimal part is a \`float\`, text is a \`str\` and \`True\` or \`False\` is a \`bool\`. The type decides what an operation means: adding two numbers adds them, adding two strings glues them together.

When data comes from a file it often arrives as text. You convert it with \`int(...)\`, \`float(...)\` or \`str(...)\` before doing arithmetic.`,
      bullets: [
        'int, float, str, bool',
        '`+` means different things for numbers and text',
        'Text from files must be converted with `float(...)` before maths',
      ],
    },
    {
      type: 'code',
      id: 'types-code',
      title: 'Types, arithmetic and f-strings',
      lang: 'python',
      snippet: '02_types_values',
      code: `visitors = 142            # int: a whole number
sales = 809.6             # float: a number with a decimal part
weekday = "Sun"           # str: text
is_busy = sales >= 800    # bool: True or False

print(type(visitors).__name__, type(sales).__name__, type(weekday).__name__, type(is_busy).__name__)
print("sales per visitor:", round(sales / visitors, 2))
print("whole-number division:", 142 // 10, "remainder:", 142 % 10)
print("'5' + '5' =", "5" + "5", "  but  5 + 5 =", 5 + 5)
print(f"{weekday}: {visitors} visitors, {sales:.2f} EUR, busy={is_busy}")
print(int("12") + 1, float("3.5") * 2, str(7) + " days")`,
      output: `int float str bool
sales per visitor: 5.7
whole-number division: 14 remainder: 2
'5' + '5' = 55   but  5 + 5 = 10
Sun: 142 visitors, 809.60 EUR, busy=True
13 7.0 7 days`,
      run: true,
    },
    {
      type: 'lab',
      id: 'types-lab-block',
      labId: 'types-lab',
      title: 'Types lab',
      intro: 'Try values and operations and watch the type of every result.',
      steps: [
        'Enter 5 and 5 as numbers, then as text, and compare the results of the plus operation.',
        'Change a value from whole number to decimal and see which type results.',
        'Look for an operation that raises an error and read the reason.',
      ],
      expect: 'The same symbol behaves differently depending on the type, which is why types matter before any maths.',
    },
    {
      type: 'text',
      id: 'lists-dicts',
      title: 'Lists and dictionaries',
      body: `A **list** keeps values in order. Positions start at 0, so \`sales[0]\` is the first value and \`sales[-1]\` the last. A slice such as \`sales[1:3]\` starts at position 1 and stops **before** position 3.

A **dictionary** stores pairs: you look up a value by a key, such as a weekday name. A list comprehension is a one-line loop that builds a new list.`,
      bullets: [
        'List: ordered, positions start at 0',
        'Slice `a[1:3]` includes 1 and 2, not 3',
        'Dictionary: key to value',
        'List comprehension: a loop that builds a list',
      ],
    },
    {
      type: 'code',
      id: 'lists-code',
      title: 'The first week of sales as a list and a dictionary',
      lang: 'python',
      snippet: '03_lists_dicts',
      code: `days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
sales = [719.93, 745.43, 610.98, 662.21, 679.02, 643.73, 809.6]  # the first week of the file

print("how many:", len(sales), " first:", sales[0], " last:", sales[-1])
print("Tue and Wed:", sales[1:3])

week = dict(zip(days, sales))          # a dict maps a key to a value
print("Sat ->", week["Sat"])
print("best day:", max(week, key=week.get))

big = [s for s in sales if s >= 700]   # list comprehension = a loop that builds a list
print("days at or above 700:", len(big), big)
print("average:", round(sum(sales) / len(sales), 2))`,
      output: `how many: 7  first: 719.93  last: 809.6
Tue and Wed: [745.43, 610.98]
Sat -> 643.73
best day: Sun
days at or above 700: 3 [719.93, 745.43, 809.6]
average: 695.84`,
      run: true,
    },
    {
      type: 'text',
      id: 'loops-functions',
      title: 'Loops and functions',
      body: `A \`for\` loop repeats the indented lines once per item. A common pattern is an **accumulator**: start from zero, add inside the loop, use the result after the loop. A **function** gives a rule a name so that you can reuse it, and a default argument such as \`threshold=800\` lets callers override only when needed.

The next script reads the real file with the standard \`csv\` module, one row at a time, and applies the busy rule to every day.`,
      bullets: [
        '`for` repeats the indented block',
        'Accumulator: start at 0, add in the loop',
        '`def name(arguments):` packages a rule',
        'Default arguments: `threshold=800`',
      ],
    },
    {
      type: 'code',
      id: 'loop-code',
      title: 'Count busy days with a loop and a function',
      lang: 'python',
      snippet: '04_loops_functions',
      code: `import csv

def is_busy(sales_eur, threshold=800):
    """A function packages a rule so you can reuse it."""
    return sales_eur >= threshold

def summarize(values):
    return min(values), max(values), sum(values) / len(values)

all_sales = []
busy_days = 0
with open("data/cafe_days.csv", newline="") as f:
    for row in csv.DictReader(f):          # one dict per CSV row
        value = float(row["sales_eur"])    # CSV text must become a number
        all_sales.append(value)
        if is_busy(value):
            busy_days += 1

low, high, mean = summarize(all_sales)
print("days read:", len(all_sales))
print("busy days:", busy_days)
print("lowest, highest, mean sales:", low, high, round(mean, 2))
print("busy days if the bar were 1000:", sum(1 for v in all_sales if is_busy(v, threshold=1000)))`,
      output: `days read: 300
busy days: 135
lowest, highest, mean sales: 396.2 1322.48 804.5
busy days if the bar were 1000: 51`,
      run: true,
    },
    {
      type: 'lab',
      id: 'loop-trace-block',
      labId: 'loop-trace',
      title: 'Loop trace',
      intro: 'Step through a loop one iteration at a time and watch the variables change.',
      steps: [
        'Press step and read the value of the loop variable and the accumulator after each iteration.',
        'Predict the final accumulator before you reach the end, then check yourself.',
        'Choose "Condition: find the busiest morning" under Program, step through it, and note which line is skipped when the test is False.',
      ],
      expect: 'A loop is just the same few lines run again with new values; nothing magic happens between steps.',
    },
    {
      type: 'callout',
      id: 'why-these-basics',
      tone: 'why',
      title: 'Why this matters later',
      body: 'The busy rule in the script, sales of 800 or more, is exactly how the label `busy` was made. In pandas you will write the same comparison once and apply it to all 300 rows with no loop at all.',
    },
    {
      type: 'links',
      id: 'python-links',
      title: 'Go deeper in the course lessons',
      items: [
        {
          course: 'python',
          lesson: 'python-variables-types',
          label: 'Variables and types',
          why: 'More practice with int, float, str and bool conversions.',
        },
        {
          course: 'python',
          lesson: 'py-lists',
          label: 'Lists',
          why: 'Indexing, slicing and list comprehensions in detail.',
        },
        {
          course: 'python',
          lesson: 'py-dicts',
          label: 'Dictionaries',
          why: 'Key lookups and looping over pairs.',
        },
        {
          course: 'python',
          lesson: 'py-loops',
          label: 'Loops',
          why: 'for and while loops and accumulator patterns.',
        },
        {
          course: 'python',
          lesson: 'python-control-flow',
          label: 'Control flow',
          why: 'The if and else logic behind rules like busy or quiet.',
        },
        {
          course: 'python',
          lesson: 'python-functions-basics',
          label: 'Functions',
          why: 'Parameters, defaults and return values.',
        },
      ],
    },
    {
      type: 'quiz',
      id: 'python-quiz',
      questions: [
        {
          q: 'What does `"5" + "5"` give?',
          choices: ['10', '55', 'An error', '5'],
          answer: 1,
          explain: 'Both values are text, so plus glues them: 55. The tempting answer 10 would need numbers; convert first with `int("5") + int("5")`.',
        },
        {
          q: 'With `sales = [719.93, 745.43, 610.98, 662.21]`, what is `sales[1:3]`?',
          choices: ['[719.93, 745.43, 610.98]', '[745.43, 610.98, 662.21]', '[745.43, 610.98]', '[610.98]'],
          answer: 2,
          explain: 'A slice starts at position 1 (the second value) and stops before position 3. Beginners often expect position 3 to be included or counting to start at 1; both are wrong in Python.',
        },
        {
          q: 'You read `row["sales_eur"]` from a CSV file with the `csv` module and compare it with 800. What goes wrong without `float(...)`?',
          choices: [
            'The comparison between text and a number fails with an error',
            'Nothing, Python converts automatically',
            'The value is rounded',
            'The row is skipped silently',
          ],
          answer: 0,
          explain: 'The csv module returns text. Comparing text with a number raises a TypeError instead of guessing. Python does not convert automatically, which is a safety feature.',
        },
        {
          q: 'What does `is_busy(value, threshold=1000)` do compared with `is_busy(value)`?',
          choices: [
            'It changes the function for all later calls',
            'It raises an error because the default is 800',
            'It ignores the threshold',
            'It uses 1000 for this call only',
          ],
          answer: 3,
          explain: 'A default argument is only a fallback for calls that leave it out. Passing a value overrides it for that one call; the function itself is unchanged. In the run above 51 days reach 1000.',
        },
      ],
    },
    {
      type: 'exercise',
      id: 'python-exercise',
      prompt: 'Write `busy_label(sales_eur, threshold=800)` that returns "busy" or "quiet". Apply it to the first week of sales with a list comprehension, count each label with a dictionary and a loop, and call it once with a lower threshold.',
      starter: `def busy_label(sales_eur, threshold=800):
    ...

week = [719.93, 745.43, 610.98, 662.21, 679.02, 643.73, 809.6]
`,
      hints: [
        'A conditional expression has the form: value if condition else other value, for example `"busy" if is_big else "quiet"`.',
        '`counts.get(label, 0) + 1` reads the old count or starts from 0.',
        'Pass the threshold by name: `busy_label(745.43, threshold=700)`.',
      ],
      solution: `def busy_label(sales_eur, threshold=800):
    return "busy" if sales_eur >= threshold else "quiet"

week = [719.93, 745.43, 610.98, 662.21, 679.02, 643.73, 809.6]
labels = [busy_label(s) for s in week]
print(labels)

counts = {}
for label in labels:
    counts[label] = counts.get(label, 0) + 1
print(counts)
print("with a lower bar of 700:", busy_label(745.43, threshold=700))`,
      selfCheck: 'The list should hold six "quiet" labels and one "busy" (the Sunday at 809.6), the dictionary should read quiet: 6 and busy: 1, and the call with a threshold of 700 should return busy.',
    },
  ],
};
