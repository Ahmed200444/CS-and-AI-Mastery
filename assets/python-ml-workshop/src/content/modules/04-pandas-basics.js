// Workshop module content: plain text only. Code blocks mirror python/snippets/<snippet>.py and outputs are captured by python/run_all.py.
export default {
  id: 'pandas-basics',
  title: 'pandas: tables, masks, missing values, groupby',
  minutes: 18,
  summary: 'Read the cafe table, filter rows with boolean masks, handle gaps, and summarize groups without confusing patterns with causes.',
  objectives: [
    'Describe a DataFrame: rows, columns, an index, a Series per column.',
    'Filter rows with a boolean mask and combine masks with `&` and `~`.',
    'Count missing values and explain the choices: fill, drop or leave to a pipeline.',
    'Summarize with groupby and read the result without claiming a cause.',
  ],
  blocks: [
    {
      type: 'text',
      id: 'dataframe',
      title: 'A DataFrame is a labelled table',
      body: `A **DataFrame** has rows, named columns and an index. One column is a **Series**; a list of column names gives a smaller DataFrame. \`df.shape\`, \`df.columns\`, \`df.dtypes\` and \`df.describe()\` are your first four questions about any new table.

Watch the number columns that contain gaps. \`morning_visitors\` has 9 missing values, so pandas shows it as decimals (110.0) even though every real value is a whole number. A missing value is stored as NaN, which is a float.`,
      bullets: [
        'Rows = days, columns = measurements',
        'One column = Series; several columns = DataFrame',
        'First questions: shape, columns, dtypes, describe',
        'Gaps are NaN, so whole-number columns can look like decimals',
      ],
    },
    {
      type: 'diagram',
      id: 'df-anatomy-diagram',
      name: 'df-anatomy',
      caption: 'A DataFrame: an index down the side, named columns across the top, one Series per column.',
      alt: 'A table with an index column on the left, column names on top, and one column highlighted as a Series.',
    },
    {
      type: 'code',
      id: 'anatomy-code',
      title: 'Shape, columns, types and a summary',
      lang: 'python',
      snippet: '07_pandas_anatomy',
      code: `import pandas as pd

df = pd.read_csv("data/cafe_days.csv")
print("shape:", df.shape)
print("columns:", list(df.columns))
print("number columns:", df.select_dtypes("number").shape[1], "| text columns:", df.shape[1] - df.select_dtypes("number").shape[1])
print(df[["temp_c", "morning_visitors", "sales_eur"]].describe().round(1))
print("one column is a Series:", type(df["sales_eur"]).__name__)
print("a list of columns is a DataFrame:", type(df[["sales_eur"]]).__name__)`,
      output: `shape: (300, 11)
columns: ['day_id', 'weekday', 'is_weekend', 'temp_c', 'rain_mm', 'promo', 'event', 'morning_visitors', 'sales_eur', 'busy', 'closing_receipts']
number columns: 10 | text columns: 1
       temp_c  morning_visitors  sales_eur
count   282.0             291.0      300.0
mean     16.5             137.4      804.5
std       6.0              34.1      188.7
min       2.9              56.0      396.2
25%      11.5             112.0      666.5
50%      17.2             134.0      779.0
75%      21.5             162.5      943.8
max      29.6             231.0     1322.5
one column is a Series: Series
a list of columns is a DataFrame: DataFrame`,
      note: 'The exact text for column types differs between pandas versions, so this script prints counts instead.',
      run: true,
    },
    {
      type: 'text',
      id: 'masks',
      title: 'Boolean masks pick rows',
      body: 'A comparison on a column gives one True or False per row. That column of True and False is a **mask**. Put it inside `df.loc[mask, columns]` to keep only the True rows. Combine masks with `&` (and), `|` (or) and `~` (not), and always put each comparison in brackets, because `&` binds tighter than a comparison.',
      bullets: [
        'Comparison on a column gives a mask',
        '`df.loc[mask, columns]` keeps the True rows',
        '`&` and, `|` or, `~` not: brackets around each comparison',
        'The mean of a 0/1 column is a share',
      ],
    },
    {
      type: 'diagram',
      id: 'mask-filter-diagram',
      name: 'mask-filter',
      caption: 'The mask is built from a comparison, then used to keep only the matching rows.',
      alt: 'A column of values becomes a column of True and False, and only the rows marked True are kept in the result.',
    },
    {
      type: 'code',
      id: 'masks-code',
      title: 'Weekend, promo and rain masks',
      lang: 'python',
      snippet: '08_pandas_masks',
      code: `import pandas as pd

df = pd.read_csv("data/cafe_days.csv")
weekend = df["is_weekend"] == 1                  # a mask: one True/False per row
print(weekend.head(7).tolist())
print("weekend days:", weekend.sum())

print("mean sales, weekend:", round(df.loc[weekend, "sales_eur"].mean(), 1))
print("mean sales, weekday:", round(df.loc[~weekend, "sales_eur"].mean(), 1))

promo_on_weekday = (df["promo"] == 1) & (df["is_weekend"] == 0)   # & needs the brackets
print("promo days that are not weekends:", promo_on_weekday.sum())
print(df.loc[promo_on_weekday, ["day_id", "weekday", "sales_eur"]].head(3))
print("very rainy days (rain_mm > 10):", (df["rain_mm"] > 10).sum())`,
      output: `[False, False, False, False, False, True, True]
weekend days: 85
mean sales, weekend: 997.0
mean sales, weekday: 728.4
promo days that are not weekends: 41
    day_id weekday  sales_eur
11      11     Fri     883.48
14      14     Mon     522.41
17      17     Thu     791.49
very rainy days (rain_mm > 10): 19`,
      run: true,
    },
    {
      type: 'lab',
      id: 'mask-lab-block',
      labId: 'mask-lab',
      title: 'Mask lab',
      intro: 'Build a mask from a condition and see which rows survive.',
      steps: [
        'Set Condition 1 to `is_weekend == 1` and untick "Add a second condition": 85 rows remain.',
        'Tick the second condition again, combine with and, then with or, and compare the counts.',
        'With one condition, switch `==` to `!=`: 85 + 215 = 300. Now set the column to `temp_c` and the value to 15, and compare greater-than with less-than-or-equal: 166 + 116 = 282, because 18 temperatures are missing.',
      ],
      expect: 'The mask is just a column of True and False; the filtered table is the rows where it says True.',
    },
    {
      type: 'text',
      id: 'missing',
      title: 'Missing values',
      body: `Two columns have gaps: \`temp_c\` (18 missing) and \`morning_visitors\` (9 missing). 27 days have at least one gap. You have three honest options: drop the rows, fill the gaps with a typical value such as the median, or leave them to a pipeline that fills them correctly later.

Filling means **inventing** a value, so you must decide where the typical value comes from. If it is computed from all rows, test rows influence it. In the machine-learning part the median is always computed from the training rows only.`,
      bullets: [
        '`df.isna().sum()` counts gaps per column',
        'Drop: simple, loses rows (273 of 300 would remain)',
        'Fill: the median is robust to outliers',
        'Later: the fill value is learned from TRAIN only',
      ],
    },
    {
      type: 'code',
      id: 'missing-code',
      title: 'Find and fill gaps',
      lang: 'python',
      snippet: '09_pandas_missing',
      code: `import pandas as pd

df = pd.read_csv("data/cafe_days.csv")
gaps = df.isna().sum()
print(gaps[gaps > 0])
print("days with at least one gap:", df.isna().any(axis=1).sum())

v = df["morning_visitors"]
print("mean skips the gaps:", round(v.mean(), 2), "from", v.count(), "values")
median = v.median()
filled = v.fillna(median)
print("median used to fill:", median, "-> values now:", filled.count())
print("mean after filling:", round(filled.mean(), 2))
print("rows left if we drop every gap:", len(df.dropna()))`,
      output: `temp_c              18
morning_visitors     9
dtype: int64
days with at least one gap: 27
mean skips the gaps: 137.4 from 291 values
median used to fill: 134.0 -> values now: 300
mean after filling: 137.3
rows left if we drop every gap: 273`,
      run: true,
    },
    {
      type: 'text',
      id: 'groupby',
      title: 'groupby: split, summarize, combine',
      body: '`groupby("weekday")` splits the table by weekday, summarizes each part (here the mean sales) and combines the results into one small table. It answers questions such as: how do weekends differ, or how do promo days differ?',
      bullets: [
        'Split by a column',
        'Summarize each group (mean, count, ...)',
        'Combine into one table',
        '`agg` names several summaries at once',
      ],
    },
    {
      type: 'diagram',
      id: 'groupby-flow-diagram',
      name: 'groupby-flow',
      caption: 'Split the rows into groups, summarize each group, combine the summaries.',
      alt: 'A table is split into separate groups, each group is reduced to one number, and the numbers are combined into a small table.',
    },
    {
      type: 'code',
      id: 'groupby-code',
      title: 'Mean sales by weekday and by promo',
      lang: 'python',
      snippet: '10_pandas_groupby',
      code: `import pandas as pd

df = pd.read_csv("data/cafe_days.csv")
order = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
by_day = df.groupby("weekday")["sales_eur"].mean().reindex(order)
print(by_day.round(1))

print(df.groupby("promo").agg(days=("day_id", "count"),
                              mean_sales=("sales_eur", "mean"),
                              busy_rate=("busy", "mean")).round(2))

weekdays_only = df[df["is_weekend"] == 0]
print("promo effect on weekdays only:")
print(weekdays_only.groupby("promo")["sales_eur"].mean().round(1))
print(df[["promo", "morning_visitors", "closing_receipts"]].corrwith(df["sales_eur"]).round(2))`,
      output: `weekday
Mon     726.2
Tue     742.8
Wed     734.2
Thu     729.4
Fri     709.4
Sat    1010.0
Sun     983.7
Name: sales_eur, dtype: float64
       days  mean_sales  busy_rate
promo                             
0       237      765.20       0.37
1        63      952.33       0.76
promo effect on weekdays only:
promo
0    695.4
1    868.2
Name: sales_eur, dtype: float64
promo               0.40
morning_visitors    0.92
closing_receipts    0.99
dtype: float64`,
      run: true,
    },
    {
      type: 'lab',
      id: 'missing-groupby-lab-block',
      labId: 'missing-groupby-lab',
      title: 'Missing values and groupby lab',
      intro: 'Choose how to treat gaps, then group the table and watch the group summaries change.',
      steps: [
        'Pick a column with gaps, then compare the drop, mean and median rows of the table.',
        'Group by weekday and by promo.',
        'Find a group whose row count is small and ask how much you trust its mean.',
      ],
      expect: 'Filling choices move the numbers a little; small groups give shaky means.',
    },
    {
      type: 'callout',
      id: 'correlation-not-cause',
      tone: 'warn',
      title: 'A pattern is not a reason',
      body: `Promo days average 952.33 EUR against 765.20 for other days, and the busy rate is 0.76 against 0.37. Even on weekdays only, promo days sell more (868.2 against 695.4). The correlation between promo and sales is 0.40. A table like this cannot tell you whether the promo **caused** the extra sales. In this invented dataset the author built a promo effect in, so we happen to know; in real data a manager might simply run promos on days that were already going to be busy.

The starkest example in the file: \`closing_receipts\` has a correlation of 0.99 with sales. Receipts do not cause sales; both are produced by the same busy day.`,
    },
    {
      type: 'links',
      id: 'pandas-links',
      title: 'Go deeper in the course lessons',
      items: [
        {
          course: 'data-science',
          lesson: 'ds-pandas',
          label: 'pandas',
          why: 'DataFrames, selection and groupby in more depth.',
        },
        {
          course: 'data-science',
          lesson: 'ds-cleaning',
          label: 'Cleaning data',
          why: 'More ways to deal with gaps, duplicates and odd values.',
        },
        {
          course: 'data-science',
          lesson: 'ds-eda',
          label: 'Exploratory analysis',
          why: 'A routine for looking at a new table before modelling.',
        },
      ],
    },
    {
      type: 'quiz',
      id: 'pandas-quiz',
      questions: [
        {
          q: 'You want weekend days with a promo. Which is the correct way to write the mask?',
          choices: [
            'df["is_weekend"] == 1 and df["promo"] == 1',
            '(df["is_weekend"] == 1) & (df["promo"] == 1)',
            'df["is_weekend"] == 1 & df["promo"] == 1',
            'df["is_weekend"] + df["promo"]',
          ],
          answer: 1,
          explain: 'Masks combine with `&` and each comparison needs brackets. The plain word `and` raises an error because pandas cannot decide for a whole column at once, and without brackets `&` runs first and breaks the comparison.',
        },
        {
          q: 'The median of `morning_visitors` is 134. What does `fillna(134)` do to the 9 gaps?',
          choices: [
            'Recovers the true values',
            'Deletes the rows',
            'Puts in a typical value, which is a guess',
            'Raises the mean a lot',
          ],
          answer: 2,
          explain: 'Filling invents a plausible value; it does not recover what was missing. The mean barely moves (137.4 before, 137.3 after) because the median sits close to the middle.',
        },
        {
          q: 'Promo days earn clearly more than other days. What can you conclude?',
          choices: [
            'The promo days differ in sales, and the table alone cannot show why',
            'The promo causes the extra sales',
            'Promos are useless',
            'The data is wrong',
          ],
          answer: 0,
          explain: 'A group difference is a pattern. Whether the promo caused it needs a design, such as comparing similar days or randomizing. The tempting first answer treats correlation as cause.',
        },
        {
          q: 'After `df.dropna()`, how many of the 300 rows are left in this file?',
          choices: ['291', '282', '300', '273'],
          answer: 3,
          explain: 'Dropping any row with any gap removes 27 days (18 missing temperatures and 9 missing visitor counts, with no overlap), leaving 273. Dropping per column separately would leave 291 or 282 and would not be the same table.',
        },
      ],
    },
    {
      type: 'exercise',
      id: 'pandas-exercise',
      prompt: 'Add a column `rainy` that is True when `rain_mm` is above 5. Use groupby to show the number of days, the mean sales and the mean visitors for rainy and dry days. Then repeat the mean sales for weekdays only. Why look at weekdays only?',
      starter: `import pandas as pd

df = pd.read_csv("data/cafe_days.csv")
`,
      hints: [
        'A new column can be assigned from a comparison: `df["rainy"] = df["rain_mm"] ...`',
        '`agg(days=("day_id", "count"), ...)` names each summary.',
        'Weekends are busier and may be rainy by chance; restricting to weekdays removes that confusion.',
      ],
      solution: `import pandas as pd

df = pd.read_csv("data/cafe_days.csv")
df["rainy"] = df["rain_mm"] > 5                  # a new True/False column from a comparison
print(df.groupby("rainy").agg(days=("day_id", "count"),
                              mean_sales=("sales_eur", "mean"),
                              mean_visitors=("morning_visitors", "mean")).round(1))
weekdays = df[df["is_weekend"] == 0]
print("weekdays only:")
print(weekdays.groupby("rainy")["sales_eur"].mean().round(1))`,
      selfCheck: 'You should see 257 dry days with a mean of 819.3 EUR and 43 rainy days with 715.8 EUR; on weekdays only the means are 743.2 and 633.4. Rain days are quieter either way, but this still shows a pattern, not proof. Checking weekdays alone matters because weekends sell more, and that difference could otherwise be mistaken for an effect of rain.',
    },
  ],
};
