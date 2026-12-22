// Workshop module content: plain text only. Code blocks mirror python/snippets/<snippet>.py and outputs are captured by python/run_all.py.
export default {
  id: 'ml-pipeline',
  title: 'The machine-learning pipeline',
  minutes: 12,
  summary: 'Features and labels, a seeded train/test split, why a baseline matters, and how overfitting hides behind a high training score.',
  objectives: [
    'Separate features (X) from the label (y) and decide which columns are legal features.',
    'Split data into train and test with a seed, and explain what the seed does and does not mean.',
    'Compare a model with a baseline and explain why accuracy can mislead on rare events.',
    'Recognise overfitting from the gap between training and test scores.',
  ],
  blocks: [
    {
      type: 'diagram',
      id: 'pipeline-diagram',
      name: 'pipeline',
      caption: 'The loop for the rest of the workshop: data, split, fit on train, evaluate on test.',
      alt: 'A flow from raw data to a split into train and test, a model fitted on the train part, and an evaluation on the test part.',
    },
    {
      type: 'text',
      id: 'features-labels',
      title: 'Features and a label',
      body: `**Features** (X) are the inputs; the **label** (y) is what you want to predict. Here the label is \`busy\`, and the features are what the cafe knows when it opens: \`temp_c\`, \`rain_mm\`, \`promo\`, \`event\`, \`is_weekend\` and \`morning_visitors\`. The rule for a legal feature is simple: **you must be able to know it at the moment you predict**. That rules out \`closing_receipts\`.

When the label is a category (busy or not) the task is **classification**. When it is a number (sales in euros) the task is **regression**.`,
      bullets: [
        'Features X: known when we predict',
        'Label y: what we predict',
        'Category label: classification',
        'Number label: regression',
        'Illegal feature: anything known only later (closing_receipts)',
      ],
    },
    {
      type: 'diagram',
      id: 'class-vs-reg-diagram',
      name: 'class-vs-reg',
      caption: 'Classification answers with a class, regression answers with a number.',
      alt: 'Two panels: one separates points into two classes by a boundary, the other draws a line through points to predict a number.',
    },
    {
      type: 'text',
      id: 'split',
      title: 'Hold out a test set',
      body: `A model must be judged on days it never saw. So we split the rows: the **training set** is for fitting, the **test set** is for one final grade. With 300 days and a test fraction of 0.25 we get 225 training days and 75 test days.

A split is random, and a **seed** (\`random_state\`) fixes the shuffle so that you can repeat it. The **same seed gives the same split**. A different seed gives a different split that is just as valid, not a better or worse one; it only changes which days land in the test set and therefore changes the score a little.`,
      bullets: [
        '225 train days, 75 test days',
        'Same seed: identical split',
        'Different seed: a different, equally valid split',
        'Never look at the test set while building the model',
      ],
      notes: 'Mention that the seed is not a tuning knob. Trying seeds until the score looks good is cheating, because it uses the test set to choose.',
    },
    {
      type: 'diagram',
      id: 'split-bar-diagram',
      name: 'split-bar',
      caption: 'A split bar: most rows train the model, a held-back slice grades it.',
      alt: 'A horizontal bar divided into a larger training part and a smaller test part.',
    },
    {
      type: 'code',
      id: 'split-code',
      title: 'A seeded split, repeated and changed',
      lang: 'python',
      snippet: '12_split_seed',
      code: `import pandas as pd
from sklearn.model_selection import train_test_split

df = pd.read_csv("data/cafe_days.csv")
FEATURES = ["temp_c", "rain_mm", "promo", "event", "is_weekend", "morning_visitors"]
X = df[FEATURES]          # features: what we know when the cafe opens
y = df["busy"]            # label: what we want to predict

X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.25, random_state=42)
print("train rows:", len(X_train), " test rows:", len(X_test))
print("busy share  train:", round(y_train.mean(), 3), " test:", round(y_test.mean(), 3))

again, _, _, _ = train_test_split(X, y, test_size=0.25, random_state=42)
print("same seed, same split:", list(again.index) == list(X_train.index))

other, _, _, _ = train_test_split(X, y, test_size=0.25, random_state=7)
shared = len(set(other.index) & set(X_train.index))
print("seed 7 vs seed 42: train rows in common:", shared, "of", len(X_train))
print("test rows also in train? (should be 0):", len(set(X_test.index) & set(X_train.index)))`,
      output: `train rows: 225  test rows: 75
busy share  train: 0.467  test: 0.4
same seed, same split: True
seed 7 vs seed 42: train rows in common: 169 of 225
test rows also in train? (should be 0): 0`,
      run: true,
    },
    {
      type: 'lab',
      id: 'split-lab-block',
      labId: 'split-lab',
      title: 'Split lab',
      intro: 'Shuffle the days with a seed and see which land in train and which in test.',
      steps: [
        'Find the line that says the same seed run twice gives identical sets.',
        'Change the seed and watch which days move.',
        'Check that no day is ever in both sets.',
      ],
      expect: 'The lab uses its own shuffle, so its sets differ from scikit-learn for the same seed number; the idea is identical, the exact days are not.',
    },
    {
      type: 'text',
      id: 'baseline',
      title: 'Always compare with a baseline',
      body: 'A **baseline** is the dumbest sensible predictor: always answer with the most common class. Any model has to beat it. This also exposes the trap in **accuracy**. If only 22 of 300 days are very busy (sales of 1100 EUR or more, about 7 percent), a model that always says "not very busy" is right about 93 percent of the time and never finds a single very busy day. High accuracy, zero recall.',
      bullets: [
        'Baseline = always the most common class',
        'Rare event: always-no scores high accuracy',
        'Check recall and precision, not accuracy alone',
      ],
    },
    {
      type: 'code',
      id: 'baseline-code',
      title: 'A baseline that scores 93 percent and finds nothing',
      lang: 'python',
      snippet: '13_baseline_imbalance',
      code: `import pandas as pd
from sklearn.dummy import DummyClassifier
from sklearn.metrics import accuracy_score, recall_score, precision_score
from sklearn.model_selection import train_test_split

df = pd.read_csv("data/cafe_days.csv")
FEATURES = ["temp_c", "rain_mm", "promo", "event", "is_weekend", "morning_visitors"]

# A rare label for this demo: only the very best days (sales of 1100 EUR or more).
df["very_busy"] = (df["sales_eur"] >= 1100).astype(int)
print("very busy days:", df["very_busy"].sum(), "of", len(df), "=", round(df["very_busy"].mean(), 3))

X_train, X_test, y_train, y_test = train_test_split(
    df[FEATURES], df["very_busy"], test_size=0.25, random_state=42, stratify=df["very_busy"])

always_no = DummyClassifier(strategy="most_frequent").fit(X_train, y_train)
pred = always_no.predict(X_test)
print("accuracy of 'always say not very busy':", round(accuracy_score(y_test, pred), 3))
print("recall (very busy days found):", recall_score(y_test, pred))
print("precision:", precision_score(y_test, pred, zero_division=0), "(no positive predictions at all)")

# For the real 'busy' label (45% of days) the same trick scores much lower:
print("baseline accuracy for 'busy' (always no):", round(1 - df["busy"].mean(), 3))`,
      output: `very busy days: 22 of 300 = 0.073
accuracy of 'always say not very busy': 0.933
recall (very busy days found): 0.0
precision: 0.0 (no positive predictions at all)
baseline accuracy for 'busy' (always no): 0.55`,
      run: true,
    },
    {
      type: 'text',
      id: 'fit-quality',
      title: 'Underfitting and overfitting',
      body: `A model that is too simple **underfits**: it misses real structure, so both scores are poor. A model that is too flexible **overfits**: it memorizes quirks of the training days, so the training score keeps rising while the test score falls. A high training score is therefore never evidence of a good model. Look at the **gap**.

The experiment uses only 10 training days and fits curves of growing flexibility. Degree 0 ignores the feature (the underfit end); degree 7 has enough freedom to chase almost every training point.`,
      bullets: [
        'Too simple: both scores low (underfit)',
        'Too flexible: train high, test low (overfit)',
        'Train score alone proves nothing',
        'The gap between train and test is the signal',
      ],
    },
    {
      type: 'diagram',
      id: 'bias-variance-diagram',
      name: 'bias-variance',
      caption: 'As flexibility grows, training error keeps falling but test error eventually rises.',
      alt: 'Two curves against model flexibility: training error falls steadily while test error falls then rises, forming a U shape.',
    },
    {
      type: 'code',
      id: 'overfit-code',
      title: 'Train R2 versus test R2 as flexibility grows',
      lang: 'python',
      snippet: '14_over_underfit',
      code: `import numpy as np
import pandas as pd
from sklearn.linear_model import LinearRegression
from sklearn.metrics import r2_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import PolynomialFeatures, StandardScaler

df = pd.read_csv("data/cafe_days.csv").dropna(subset=["morning_visitors"])
small = df.sample(n=20, random_state=1)                 # only 10 days to learn from: overfitting is easy to see
X = small[["morning_visitors"]]
y = small["sales_eur"]
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.5, random_state=0)

print("degree  train R2  test R2")
for degree in [0, 1, 3, 5, 7]:
    if degree == 0:
        pred_train = np.full(len(y_train), y_train.mean())      # underfit: ignore the feature
        pred_test = np.full(len(y_test), y_train.mean())
    else:
        model = make_pipeline(StandardScaler(), PolynomialFeatures(degree), LinearRegression())
        model.fit(X_train, y_train)
        pred_train, pred_test = model.predict(X_train), model.predict(X_test)
    print(f"{degree:>6}  {r2_score(y_train, pred_train):8.3f}  {r2_score(y_test, pred_test):7.3f}")`,
      output: `degree  train R2  test R2
     0     0.000   -0.007
     1     0.908    0.817
     3     0.938    0.792
     5     0.952    0.282
     7     0.976  -57.780`,
      note: 'R2 is explained in the linear regression module. For now read it as: 1 is perfect, 0 is no better than guessing the average, negative is worse than guessing the average.',
      run: true,
    },
    {
      type: 'lab',
      id: 'fit-lab-block',
      labId: 'fit-lab',
      title: 'Fit lab',
      intro: 'Raise the polynomial degree, which makes the curve more flexible, and compare the training and test errors.',
      steps: [
        'Set Polynomial degree to 1 and note the training and test RMSE.',
        'Raise the degree one step at a time up to 6 and watch the training error.',
        'Raise it to 7, 8 and 9 and compare the two errors again. This is a demonstration: in real work, choose the degree on validation data, never on the test set.',
      ],
      expect: 'The training error never rises. The test error stays almost flat at first, then explodes.',
    },
    {
      type: 'links',
      id: 'pipeline-links',
      title: 'Go deeper in the course lessons',
      items: [
        {
          course: 'ai-ml',
          lesson: 'ml-splits',
          label: 'Train, validation and test splits',
          why: 'Why we need held-out data and how to split it.',
        },
        {
          course: 'ai-ml',
          lesson: 'ml-overfitting',
          label: 'Overfitting',
          why: 'More on the training and test gap and how to control it.',
        },
        {
          course: 'ai-ml',
          lesson: 'aiml-supervised-learning',
          label: 'Supervised learning',
          why: 'Features, labels, classification and regression in context.',
        },
        {
          course: 'data-science',
          lesson: 'ds-feature-prep',
          label: 'Feature preparation',
          why: 'Turning a raw table into model-ready features.',
        },
      ],
    },
    {
      type: 'quiz',
      id: 'pipeline-quiz',
      questions: [
        {
          q: 'You split with `random_state=42`, then again with `random_state=7`. What is true?',
          choices: [
            'The seed 42 split is the correct one',
            'The seed 7 split is wrong because it differs',
            'The splits are identical because the data is the same',
            'The two splits differ, and both are equally valid',
          ],
          answer: 3,
          explain: 'A seed only fixes the shuffle so you can repeat it. Different seeds shuffle differently (in the run only 169 of 225 training days were shared, about what chance predicts). No seed is correct, and hunting for a flattering one would be using the test set to choose.',
        },
        {
          q: 'A model says "not very busy" for every day and scores 93.3 percent accuracy. What is the right reaction?',
          choices: [
            'Excellent, deploy it',
            'Check recall: it found 0 of the very busy days, so it is useless for the real goal',
            'Raise the threshold',
            'Collect more data and accuracy will fix itself',
          ],
          answer: 1,
          explain: 'Accuracy rewards the common class. With 7 percent positives, saying no to everything scores about 93 percent. Recall (0.0 here) exposes that it finds nothing. More data does not change the arithmetic.',
        },
        {
          q: 'Training R2 is 0.976 and test R2 is minus 57.780 for degree 7. What happened?',
          choices: [
            'The model is excellent on training so it will be excellent on new days',
            'The test set is broken',
            'It overfitted: it memorized the 10 training days',
            'The model underfitted',
          ],
          answer: 2,
          explain: 'A near-perfect training score with a terrible test score is the signature of overfitting. The tempting reading, that a high training score means a good model, is exactly what this table disproves. Underfitting would show low scores on both.',
        },
        {
          q: 'Which of these is a legal feature for predicting tomorrow\'s `busy` at opening time?',
          choices: ['is_weekend', 'closing_receipts', 'sales_eur', 'busy itself'],
          answer: 0,
          explain: 'Whether it is a weekend is known in advance. `closing_receipts` and `sales_eur` only exist after the day is over, and `busy` is the answer itself, so using it would be circular.',
        },
      ],
    },
    {
      type: 'exercise',
      id: 'pipeline-exercise',
      prompt: 'Split features and the `busy` label twice with seed 42 and a test fraction of 0.25: once plainly and once with `stratify` set to the label. Print the busy share in train and test for each, next to the share in all data. Which split keeps the shares closer to the whole?',
      starter: `import pandas as pd
from sklearn.model_selection import train_test_split

df = pd.read_csv("data/cafe_days.csv")
FEATURES = ["temp_c", "rain_mm", "promo", "event", "is_weekend", "morning_visitors"]
`,
      hints: [
        '`train_test_split(X, y, test_size=0.25, random_state=42, stratify=y)` keeps class shares.',
        'A loop over two settings avoids repeating code.',
        'The mean of the 0/1 column `busy` is the busy share.',
      ],
      solution: `import pandas as pd
from sklearn.model_selection import train_test_split

df = pd.read_csv("data/cafe_days.csv")
FEATURES = ["temp_c", "rain_mm", "promo", "event", "is_weekend", "morning_visitors"]
for name, kwargs in [("plain", {}), ("stratified", {"stratify": df["busy"]})]:
    X_train, X_test, y_train, y_test = train_test_split(
        df[FEATURES], df["busy"], test_size=0.25, random_state=42, **kwargs)
    print(f"{name:<11} busy share  train: {y_train.mean():.3f}  test: {y_test.mean():.3f}  (all: {df['busy'].mean():.3f})")`,
      selfCheck: 'Plain split: 0.467 busy in train and 0.400 in test. Stratified split: 0.449 and 0.453, both close to 0.450 overall. Stratifying matters most when a class is rare or the test set is small.',
    },
  ],
};
