// Workshop module content: plain text only. Code blocks mirror python/snippets/<snippet>.py and outputs are captured by python/run_all.py.
export default {
  id: 'welcome',
  title: 'Welcome and the plan',
  minutes: 5,
  summary: 'What the workshop builds, the one dataset it uses, and how to tell real results from toys.',
  objectives: [
    'Describe the goal: predict whether a cafe day will be busy using only facts known at opening time.',
    'Load the workshop dataset and read its shape, columns and a few rows.',
    'Tell apart a real result (captured Python output), a toy demonstration (nothing is trained) and a trained-in-browser demo.',
  ],
  blocks: [
    {
      type: 'text',
      id: 'the-goal',
      title: 'What we build in two hours',
      body: `You will go from a first line of Python to a small, honest machine-learning project. Everything revolves around **one invented dataset**: 300 days of a fictional cafe. No real people or businesses are in it.

The question for the whole workshop: **can we tell, when the cafe opens, whether today will be busy?** A day counts as busy when sales reach 800 EUR. We also try a second question: how many euros will we sell?`,
      bullets: [
        'One dataset: 300 invented cafe days',
        'Question: will today be busy? (sales of 800 EUR or more)',
        'Python first, then a real machine-learning workflow',
        'Every number you see was computed, never typed in',
      ],
      notes: 'Say out loud that the data is invented. The relationships in it were built in by the dataset author, so results describe this toy world, not real cafes.',
    },
    {
      type: 'code',
      id: 'first-look',
      title: 'A first look at the data',
      lang: 'python',
      snippet: '01_load_peek',
      code: `import pandas as pd

df = pd.read_csv("data/cafe_days.csv")
print("rows, columns:", df.shape)
print(df[["weekday", "morning_visitors", "sales_eur", "busy"]].head(3))
print("share of busy days:", round(df["busy"].mean(), 3))`,
      output: `rows, columns: (300, 11)
  weekday  morning_visitors  sales_eur  busy
0     Mon             110.0     719.93     0
1     Tue             128.0     745.43     0
2     Wed             119.0     610.98     0
share of busy days: 0.45`,
      note: 'Run it from the folder that contains the data folder. The file is read with a plain relative path.',
      run: true,
    },
    {
      type: 'callout',
      id: 'real-vs-toy',
      tone: 'why',
      title: 'Real result, trained demo, or toy?',
      body: 'Each lab carries a badge. **Trained** means a real fit happened on this page. **Toy** means a small demonstration: it counts, draws or uses numbers you set, and nothing is learned. **Static** means the output was precomputed by running Python. The in-browser machine learning is a small re-implementation, not scikit-learn itself. We checked it against scikit-learn on the same rows: linear regression agrees to 1e-6, logistic regression to 1e-4, and KNN predicts the same classes. The code outputs on the slides come from running the Python for real.',
    },
    {
      type: 'callout',
      id: 'forbidden-column',
      tone: 'warn',
      title: 'One column we will never use as a feature',
      body: 'The file has a column called `closing_receipts`. It is only known **after** the cafe closes, and it is almost a rescaled copy of the sales we want to predict. Using it would be cheating without noticing. You will meet it again as a leakage trap.',
    },
    {
      type: 'text',
      id: 'the-map',
      title: 'The map',
      body: 'Python basics, NumPy and pandas give you the tools to look at data. Matplotlib lets you see it. After a break we split the data fairly, fit a straight line, fit a probability model, try a neighbour-based model, and finish by comparing them in a small practice project.',
      bullets: [
        'Python, NumPy, pandas, Matplotlib: tools and a first look',
        'Split, fit, evaluate: the machine-learning loop',
        'Linear regression, logistic regression, KNN',
        'Compare models fairly and finish a practice classifier',
      ],
    },
    {
      type: 'quiz',
      id: 'welcome-quiz',
      questions: [
        {
          q: 'Which column must not be used to predict whether a day will be busy?',
          choices: ['is_weekend', 'morning_visitors', 'closing_receipts', 'promo'],
          answer: 2,
          explain: '`closing_receipts` is only known after closing, so at opening time you cannot have it. `morning_visitors` looks suspicious but is counted in the morning, before the prediction is needed, so it is allowed.',
        },
        {
          q: 'A friend says the demo "trains a real scikit-learn model in the browser". What is the most accurate reply?',
          choices: [
            'It is a small separate re-implementation, checked against scikit-learn on the same rows',
            'Correct, the browser runs scikit-learn',
            'It only shows pictures, nothing is computed',
            'It is a toy with made-up coefficients',
          ],
          answer: 0,
          explain: 'The browser code is its own implementation, cross-checked against scikit-learn. It is not scikit-learn, and it is not a toy: trained labs really fit on the page. Labs badged Toy count, draw or use numbers you set, without training anything.',
        },
        {
          q: 'The data is invented. What does a good score in this workshop tell you about a real cafe?',
          choices: [
            'It predicts real cafe sales well',
            'It proves visitors cause sales',
            'It proves the model is unbiased',
            'Nothing about real cafes: it only shows how the method behaves on this toy world',
          ],
          answer: 3,
          explain: 'The relationships were put in by the dataset author, so a good score only shows the method works on that world. The tempting first choice mistakes a teaching dataset for evidence about reality.',
        },
      ],
    },
    {
      type: 'exercise',
      id: 'first-exercise',
      prompt: 'Using the dataset, count how many days had a promotion, what share of all days that is, and compare the busy share on promo days with the busy share on other days.',
      starter: `import pandas as pd

df = pd.read_csv("data/cafe_days.csv")
# 1. how many days have promo equal to 1?
# 2. what share of all days is that?
# 3. mean of the busy column on promo days and on other days
`,
      hints: [
        '`df["promo"].sum()` adds the ones, because promo is 0 or 1.',
        'To select rows use a mask such as `df["promo"] == 1` inside `df.loc[mask, "busy"]`.',
        'The mean of a 0/1 column is the share of ones.',
      ],
      solution: `import pandas as pd

df = pd.read_csv("data/cafe_days.csv")
promo_days = int(df["promo"].sum())
print("promo days:", promo_days, "of", len(df))
print("share of promo days:", round(promo_days / len(df), 3))
print("busy share on promo days:", round(df.loc[df["promo"] == 1, "busy"].mean(), 3))
print("busy share on other days:", round(df.loc[df["promo"] == 0, "busy"].mean(), 3))`,
      selfCheck: 'You should find 63 promo days out of 300 (a share of 0.21), a busy share of about 0.76 on promo days and about 0.37 on the other days. A gap that large is a pattern worth noticing, but it does not tell you why it happens.',
    },
  ],
};
