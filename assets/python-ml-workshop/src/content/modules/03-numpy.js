// Workshop module content: plain text only. Code blocks mirror python/snippets/<snippet>.py and outputs are captured by python/run_all.py.
export default {
  id: 'numpy',
  title: 'NumPy: vectors and broadcasting',
  minutes: 10,
  summary: 'Do the same operation on a whole column at once, and understand how shapes stretch to fit.',
  objectives: [
    'Explain why a vectorized expression replaces a loop over values.',
    'Use a boolean array to count rows that satisfy a rule.',
    'Predict the shape of an operation between arrays using the broadcasting rule.',
    'Standardize columns with the mean and the standard deviation.',
  ],
  blocks: [
    {
      type: 'text',
      id: 'why-arrays',
      title: 'One expression for a whole column',
      body: `A NumPy array stores many numbers of one type. Arithmetic on an array applies to **every element at once**: \`sales / 100\` divides all 300 values, and a comparison with 800 returns 300 True or False values. This is called **vectorization**. It is shorter than a loop and it is how pandas and scikit-learn work inside.

The next script computes the same result with a loop and with one expression, and shows they agree.`,
      bullets: [
        'Array = many numbers, one type',
        'Operations apply to every element',
        'A comparison gives a boolean array',
        'Summing booleans counts the True values',
      ],
    },
    {
      type: 'code',
      id: 'vectorize-code',
      title: 'Loop versus vectorized',
      lang: 'python',
      snippet: '05_numpy_vectorize',
      code: `import numpy as np
import pandas as pd

sales = pd.read_csv("data/cafe_days.csv")["sales_eur"].to_numpy()      # a NumPy array of 300 floats

# loop: one value at a time
hundreds_loop = []
for s in sales:
    hundreds_loop.append(s / 100)

# vectorized: one expression for the whole array
hundreds = sales / 100

print("same answer:", np.allclose(hundreds_loop, hundreds))
print("first five, in hundreds of EUR:", np.round(hundreds[:5], 2))
is_busy = sales >= 800                                  # a boolean array
print("busy days:", is_busy.sum(), "of", is_busy.size)
print("mean, std:", round(sales.mean(), 2), round(sales.std(), 2))`,
      output: `same answer: True
first five, in hundreds of EUR: [7.2  7.45 6.11 6.62 6.79]
busy days: 135 of 300
mean, std: 804.5 188.43`,
      run: true,
    },
    {
      type: 'callout',
      id: 'std-ddof',
      tone: 'tip',
      title: 'Two standard deviations, both correct',
      body: 'NumPy printed a standard deviation of 188.43 for sales while pandas described the same column as 188.7 earlier. NumPy divides by n (population, `ddof=0`); pandas divides by n minus 1 (sample, `ddof=1`). scikit-learn scalers use the NumPy convention. Neither is a bug: know which one you are using.',
    },
    {
      type: 'diagram',
      id: 'broadcast-diagram',
      name: 'broadcast',
      caption: 'Broadcasting stretches a smaller array along the missing or size-1 dimension.',
      alt: 'A two by three table has a row of three numbers added to every row, and a column of two numbers added to every column.',
    },
    {
      type: 'code',
      id: 'broadcast-code',
      title: 'Broadcasting and standardizing columns',
      lang: 'python',
      snippet: '06_numpy_broadcast',
      code: `import numpy as np
import pandas as pd

table = np.array([[1, 2, 3],
                  [4, 5, 6]])            # shape (2, 3)
row = np.array([10, 20, 30])             # shape (3,)  -> stretched down the rows
col = np.array([[100], [200]])           # shape (2, 1) -> stretched across the columns
print(table + row)
print(table + col)

df = pd.read_csv("data/cafe_days.csv")
X = df[["morning_visitors", "sales_eur"]].dropna().to_numpy()[:4]   # four complete rows
mean = X.mean(axis=0)                    # shape (2,): one mean per column
std = X.std(axis=0)                      # population std (ddof=0), same as StandardScaler
Z = (X - mean) / std                     # (4, 2) - (2,) -> broadcasting
print("X shape:", X.shape, " mean shape:", mean.shape)
print(np.round(Z, 2))
print("column means ~0:", np.allclose(Z.mean(axis=0), 0), "| column stds = 1:", np.allclose(Z.std(axis=0), 1))`,
      output: `[[11 22 33]
 [14 25 36]]
[[101 102 103]
 [204 205 206]]
X shape: (4, 2)  mean shape: (2,)
[[-1.27  0.68]
 [ 1.5   1.17]
 [ 0.12 -1.41]
 [-0.35 -0.43]]
column means ~0: True | column stds = 1: True`,
      run: true,
    },
    {
      type: 'text',
      id: 'broadcast-rule',
      title: 'The broadcasting rule in one sentence',
      body: 'Compare the shapes from the right. Two sizes are compatible when they are equal or one of them is 1; the size-1 side is stretched to match. That is why `(4, 2) - (2,)` works: the vector of two means is subtracted from each of the four rows. The same trick is what a standard scaler does, one mean and one standard deviation per column.',
      bullets: [
        'Compare shapes from the right',
        'Equal sizes, or one of them is 1',
        'The size-1 side is stretched',
        'Standardizing = subtract the column mean, divide by the column std',
      ],
    },
    {
      type: 'lab',
      id: 'vector-lab-block',
      labId: 'vector-lab',
      title: 'Vector lab',
      intro: 'Change the operation and the number of days and see element-wise results and shapes.',
      steps: [
        'Pick each Operation in turn and read the result table.',
        'In the Grid panel, find how a column of shape (3, 1) plus a row of shape (1, 4) gives a 3 by 4 result.',
        'In your own Python, try adding arrays of shape (3,) and (4,) and read the error.',
      ],
      expect: 'One operation applies to every element at once. When broadcasting, NumPy stretches the size-1 axes so every pair meets once.',
    },
    {
      type: 'links',
      id: 'numpy-links',
      title: 'Go deeper in the course lessons',
      items: [
        {
          course: 'data-science',
          lesson: 'ds-numpy',
          label: 'NumPy arrays',
          why: 'Indexing, axes and more vectorized patterns.',
        },
        {
          course: 'practical-math-ml',
          lesson: 'pmm-vectors-similarity',
          label: 'Vectors and similarity',
          why: 'The distance between rows is the idea behind KNN later today.',
        },
      ],
    },
    {
      type: 'quiz',
      id: 'numpy-quiz',
      questions: [
        {
          q: 'If `is_busy` is the True or False array for sales of 800 or more, what does `is_busy.sum()` return?',
          choices: [
            'The total sales of busy days',
            'The number of days with sales of 800 or more',
            'An array of 300 numbers',
            'The largest sale',
          ],
          answer: 1,
          explain: 'The comparison builds True or False per day, and True counts as 1 when summed. Summing the sales themselves would mean picking the busy rows first and then adding up their sales, which is a different question.',
        },
        {
          q: 'A has shape (4, 2) and B has shape (2,). What happens with `A - B`?',
          choices: [
            'Error: shapes differ',
            'B is subtracted only from the first row',
            'B is subtracted from every row of A',
            'The result has shape (2,)',
          ],
          answer: 2,
          explain: 'Broadcasting compares from the right: 2 equals 2, and B has no row axis, so it is stretched across the four rows. Many people expect an error because the shapes are not identical, but identical is not required.',
        },
        {
          q: 'After subtracting the column mean and dividing by the column standard deviation, what are the mean and standard deviation of each column?',
          choices: ['0 and 1', '1 and 0', 'Unchanged', 'Both 0'],
          answer: 0,
          explain: 'That is the definition of standardizing. The mean is shifted to 0 and the spread rescaled to 1. A standard deviation of 0 would mean all values are identical.',
        },
        {
          q: 'The loop and the vectorized version gave the same answer. Why prefer the vectorized one?',
          choices: [
            'It is always more accurate',
            'Loops are not allowed in Python',
            'It changes the data in place',
            'It is shorter, less error-prone and is how the libraries compute internally',
          ],
          answer: 3,
          explain: 'Both gave the same numbers, so accuracy is not the reason. The gain is clarity and speed. Loops are allowed; they are just rarely the best tool for whole columns.',
        },
      ],
    },
    {
      type: 'exercise',
      id: 'numpy-exercise',
      prompt: 'Compute z-scores of `sales_eur` in one expression (no loop). Check that their mean is about 0 and their standard deviation about 1, count how many days are more than 2 standard deviations from the mean, and find the day with the highest z-score.',
      starter: `import numpy as np
import pandas as pd

sales = pd.read_csv("data/cafe_days.csv")["sales_eur"].to_numpy()
`,
      hints: [
        'z = (values minus mean) divided by std',
        '`np.abs(z)` is the distance from zero; comparing it with 2 gives a boolean array and `.sum()` counts the True values.',
        '`z.argmax()` returns the position of the maximum.',
      ],
      solution: `import numpy as np
import pandas as pd

sales = pd.read_csv("data/cafe_days.csv")["sales_eur"].to_numpy()
z = (sales - sales.mean()) / sales.std()      # one expression, no loop
print("mean of z:", round(float(z.mean()), 6), " std of z:", round(float(z.std()), 6))
print("days more than 2 std from the mean:", int((np.abs(z) > 2).sum()))
print("highest z-score:", round(float(z.max()), 2), "on day", int(z.argmax()))`,
      selfCheck: 'Mean 0.0 and standard deviation 1.0, 9 days beyond 2 standard deviations, and a highest z-score of 2.75 on day 111.',
    },
  ],
};
