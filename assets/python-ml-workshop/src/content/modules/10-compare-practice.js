// Workshop module content: plain text only. Code blocks mirror python/snippets/<snippet>.py and outputs are captured by python/run_all.py.
export default {
  id: 'compare-practice',
  title: 'Compare models and finish the practice classifier',
  minutes: 12,
  summary: 'Compare a baseline, logistic regression and KNN fairly, avoid the closing_receipts trap, and build the final leak-free pipeline yourself.',
  objectives: [
    'Compare models on the same split with the same metrics, and against a baseline.',
    'Use cross-validation on the training rows to choose settings, and open the test set once.',
    'Explain why adding closing_receipts is leakage even when it improves the score.',
    'Build a Pipeline in which the imputer, scaler and model are all fitted on training rows only.',
  ],
  blocks: [
    {
      type: 'text',
      id: 'fair-comparison',
      title: 'A fair comparison',
      body: `To compare models fairly: same split, same features, same metrics, and a baseline for scale. To choose settings (such as k) use **cross-validation on the training rows**: split the training rows into five folds, fit on four, check on the fifth, rotate, and average. The test set is touched exactly once, at the end.

In the run below the baseline gets 0.600 on the test days, logistic regression 0.920 and KNN with k = 5 gets 0.867. The cross-validated scores on the training rows (0.920 and 0.862) point the same way, which is reassuring: two independent looks agree.`,
      bullets: [
        'Same split, features and metrics',
        'Always include the baseline',
        'Cross-validate on TRAIN to choose settings',
        'Open the test set once, at the end',
      ],
    },
    {
      type: 'code',
      id: 'compare-code',
      title: 'Baseline, logistic regression and KNN, side by side',
      lang: 'python',
      snippet: '21_compare_models',
      code: `import pandas as pd
from sklearn.dummy import DummyClassifier
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, f1_score, precision_score, recall_score
from sklearn.model_selection import cross_val_score, train_test_split
from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

df = pd.read_csv("data/cafe_days.csv")
FEATURES = ["temp_c", "rain_mm", "promo", "event", "is_weekend", "morning_visitors"]
X_train, X_test, y_train, y_test = train_test_split(
    df[FEATURES], df["busy"], test_size=0.25, random_state=42)

def prep():
    return [SimpleImputer(strategy="median"), StandardScaler()]

models = {
    "baseline (most frequent)": DummyClassifier(strategy="most_frequent"),
    "logistic regression": make_pipeline(*prep(), LogisticRegression(max_iter=1000)),
    "KNN, k=5": make_pipeline(*prep(), KNeighborsClassifier(n_neighbors=5)),
}

print("model                      5-fold CV (train only)   test acc  test F1")
for name, model in models.items():
    cv = cross_val_score(model, X_train, y_train, cv=5).mean()      # no test rows touched
    model.fit(X_train, y_train)
    pred = model.predict(X_test)
    print(f"{name:<26} {cv:>14.3f} {accuracy_score(y_test, pred):14.3f} {f1_score(y_test, pred):8.3f}")

# Choose k with cross-validation on TRAIN, and open the test set exactly once at the end.
best_k = max([1, 3, 5, 9, 15, 25],
             key=lambda k: cross_val_score(make_pipeline(*prep(), KNeighborsClassifier(n_neighbors=k)),
                                           X_train, y_train, cv=5).mean())
final = make_pipeline(*prep(), KNeighborsClassifier(n_neighbors=best_k)).fit(X_train, y_train)
print("k chosen by cross-validation:", best_k, "-> one look at the test set:",
      round(final.score(X_test, y_test), 3))`,
      output: `model                      5-fold CV (train only)   test acc  test F1
baseline (most frequent)            0.533          0.600    0.000
logistic regression                 0.920          0.920    0.906
KNN, k=5                            0.862          0.867    0.833
k chosen by cross-validation: 3 -> one look at the test set: 0.907`,
      run: true,
    },
    {
      type: 'lab',
      id: 'compare-lab-block',
      labId: 'compare-lab',
      title: 'Compare lab',
      intro: 'Fit the baseline, logistic regression and KNN on the same split and compare the metrics.',
      steps: [
        'Rank the rows (KNN appears unscaled and scaled) by F1 and by accuracy and see whether the order changes.',
        'Change the seed and note whether the ranking survives.',
        'Look at the confusion matrix of each model and say which kind of mistake each makes.',
      ],
      expect: 'Logistic regression and KNN both beat the baseline by a wide margin. Logistic regression usually leads, but on some seeds a KNN row wins, so one split cannot settle the ranking. Browser numbers differ slightly from the Python run because the lab shuffles with its own routine.',
    },
    {
      type: 'callout',
      id: 'test-reuse',
      tone: 'warn',
      title: 'The test set is a one-time grade',
      body: 'Every time you look at the test score and then change something, a little of the test set leaks into your choices. After many rounds the score is optimistic and you cannot tell by how much. The script picks k = 3 by cross-validation on training rows and only then looks at the test set: 0.907. If you need to look repeatedly, split off a **validation** set or use cross-validation, and keep the test set sealed.',
    },
    {
      type: 'callout',
      id: 'different-split-different-score',
      tone: 'tip',
      title: 'Same model, different split, different score',
      body: 'The practice script splits with stratification and gets 0.853 for logistic regression; the plain split above gave 0.920 for the same model. That is five test days out of 75. A single split gives a **noisy** score: report it with that in mind, and prefer cross-validation or several seeds when the decision matters.',
    },
    {
      type: 'text',
      id: 'leakage-trap',
      title: 'The trap column, once more',
      body: 'Add `closing_receipts` to the features and the score may go up. In this run the test accuracy goes from 0.920 to 0.947. That improvement is **not real**: the column is only known after closing, and it is nearly a rescaled copy of sales (correlation 0.985). The jump is small here only because visitors already explain most of the answer; the principle does not depend on the size. A feature you cannot know when you must predict is **target leakage**, and any score that uses it describes a model you can never run.',
      bullets: [
        'closing_receipts exists only after closing',
        'Correlation 0.985 with sales: nearly a copy',
        'Score 0.920 to 0.947: looks better, cannot be used',
        'No recommended model trains on it',
      ],
    },
    {
      type: 'code',
      id: 'leakage-trap-code',
      title: 'The trap: do not copy this into a real project',
      lang: 'python',
      snippet: '22_leakage_trap',
      code: `import pandas as pd
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

df = pd.read_csv("data/cafe_days.csv")
HONEST = ["temp_c", "rain_mm", "promo", "event", "is_weekend", "morning_visitors"]
TRAP = HONEST + ["closing_receipts"]           # only known AFTER the cafe closes

for name, cols in [("honest features (known at opening)", HONEST),
                   ("TRAP: + closing_receipts", TRAP)]:
    X_train, X_test, y_train, y_test = train_test_split(
        df[cols], df["busy"], test_size=0.25, random_state=42)
    model = make_pipeline(SimpleImputer(strategy="median"), StandardScaler(),
                          LogisticRegression(max_iter=1000)).fit(X_train, y_train)
    print(f"{name:<36} test accuracy: {model.score(X_test, y_test):.3f}")

print("correlation of closing_receipts with sales_eur:",
      round(df["closing_receipts"].corr(df["sales_eur"]), 3))`,
      output: `honest features (known at opening)   test accuracy: 0.920
TRAP: + closing_receipts             test accuracy: 0.947
correlation of closing_receipts with sales_eur: 0.985`,
      run: true,
    },
    {
      type: 'callout',
      id: 'practice-rules',
      tone: 'why',
      title: 'Rules for the practice classifier',
      body: `Features known at opening: \`temp_c\`, \`rain_mm\`, \`promo\`, \`event\`, \`is_weekend\`, \`morning_visitors\`. Put the median imputer, the scaler and the model into **one Pipeline** so that \`fit\` only ever sees training rows. Choose settings with cross-validation on train. Compare with the baseline. Report accuracy, precision, recall, F1 and the confusion matrix. Say what you did not check.

The full reference script (\`mini_project.py\`) follows these rules. It chooses k = 1 by cross-validation on a stratified split and reports 0.853 accuracy for logistic regression and 0.840 for KNN against a baseline of 0.547. Treat k = 1 with suspicion: with 225 training days, the cross-validation scores for k from 1 to 25 differ by only a few days, and a very small k is the noisy end of the scale.`,
    },
    {
      type: 'lab',
      id: 'practice-lab-block',
      labId: 'practice-lab',
      title: 'Practice classifier',
      intro: 'Pick legal features, a model and a threshold, then compare your result with the baseline.',
      steps: [
        'Tick only features known at opening; the validation scores update as you choose.',
        'Read precision and recall separately, not just accuracy.',
        'Select the closing_receipts feature on purpose and read the warning the lab gives.',
      ],
      expect: 'A leak-free pipeline beats the baseline clearly; the lab warns if you choose the leaking column, because its score would not be real. Browser numbers differ slightly from Python because the browser shuffles with its own routine.',
    },
    {
      type: 'links',
      id: 'compare-links',
      title: 'Go deeper in the course lessons',
      items: [
        {
          course: 'ai-ml',
          lesson: 'ml-metrics',
          label: 'Metrics',
          why: 'Choose the metric that matches the cost of each mistake.',
        },
        {
          course: 'ai-ml',
          lesson: 'ml-tuning-leakage',
          label: 'Tuning and leakage',
          why: 'Cross-validation, validation sets and common leaks.',
        },
        {
          course: 'ai-ml',
          lesson: 'ml-overfitting',
          label: 'Overfitting',
          why: 'Why a high training score is not enough.',
        },
        {
          course: 'ai-ml',
          lesson: 'aiml-supervised-learning',
          label: 'Supervised learning',
          why: 'The whole workflow of this workshop in one place.',
        },
      ],
    },
    {
      type: 'quiz',
      id: 'compare-quiz',
      questions: [
        {
          q: 'Your model scores 0.947 after you add `closing_receipts`, against 0.920 before. What should you do?',
          choices: [
            'Keep it, a higher score is better',
            'Keep it but lower the threshold',
            'Scale it more carefully',
            'Remove it: it is unknown at prediction time, so the higher score is not real',
          ],
          answer: 3,
          explain: 'A feature that only exists after the outcome cannot be used when predicting, so the score describes an impossible model. A higher number alone never justifies a feature; ask whether you could have it in time.',
        },
        {
          q: 'You try ten values of k and keep the one with the best test accuracy. What is wrong?',
          choices: [
            'Nothing, that is how tuning works',
            'The test set helped choose k, so the reported score is optimistic',
            'Ten values are too few',
            'Test accuracy cannot be computed for KNN',
          ],
          answer: 1,
          explain: 'Selecting on the test set turns it into a second training set. Choose k with cross-validation on the training rows, then grade once. Tuning is fine; tuning on the grader is not.',
        },
        {
          q: 'Logistic regression scores 0.920 on one split and 0.853 on another. What is the most sensible reading?',
          choices: [
            'The second split is wrong',
            'The model changed',
            'A single split is noisy: five of 75 days moved the score',
            'Logistic regression is unstable by nature',
          ],
          answer: 2,
          explain: 'Neither split is wrong: they hold different days. With only 75 test days the score wobbles. Use cross-validation or several seeds to see the spread before claiming one model beats another.',
        },
        {
          q: 'Why put the imputer and scaler inside the Pipeline rather than applying them to all data first?',
          choices: [
            'Every learned statistic is then fitted on training rows only, so the test rows cannot leak into the setup',
            'It runs faster',
            'Pipelines are required by scikit-learn',
            'It removes the need for a test set',
          ],
          answer: 0,
          explain: 'A Pipeline makes the correct order automatic: fit on train, apply to test. Preprocessing all data first is the leak itself. Speed is a side effect, and no tool removes the need for a test set.',
        },
      ],
    },
    {
      type: 'exercise',
      id: 'compare-exercise',
      prompt: 'Build the rare label `very_busy` (sales of 1100 EUR or more) with a stratified split. Fit a leak-free logistic regression twice: plain and with `class_weight="balanced"`. Print accuracy, precision and recall for each, and the accuracy of the always-no baseline. What does the balanced version trade away?',
      starter: `import pandas as pd
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, precision_score, recall_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

df = pd.read_csv("data/cafe_days.csv")
FEATURES = ["temp_c", "rain_mm", "promo", "event", "is_weekend", "morning_visitors"]
y = (df["sales_eur"] >= 1100).astype(int)
`,
      hints: [
        'Use `stratify=y` so the test set holds a few rare days.',
        'Pass `class_weight=weight` to `LogisticRegression`.',
        'With `zero_division=0` precision does not fail if nothing is flagged.',
      ],
      solution: `import pandas as pd
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, precision_score, recall_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

df = pd.read_csv("data/cafe_days.csv")
FEATURES = ["temp_c", "rain_mm", "promo", "event", "is_weekend", "morning_visitors"]
y = (df["sales_eur"] >= 1100).astype(int)          # the rare label: only the very best days
X_train, X_test, y_train, y_test = train_test_split(
    df[FEATURES], y, test_size=0.25, random_state=42, stratify=y)

for name, weight in [("plain", None), ("class_weight=balanced", "balanced")]:
    model = make_pipeline(SimpleImputer(strategy="median"), StandardScaler(),
                          LogisticRegression(max_iter=1000, class_weight=weight)).fit(X_train, y_train)
    pred = model.predict(X_test)
    print(f"{name:<22} accuracy {accuracy_score(y_test, pred):.3f}  "
          f"precision {precision_score(y_test, pred, zero_division=0):.3f}  recall {recall_score(y_test, pred):.3f}")
print("always-no baseline accuracy:", round(1 - y_test.mean(), 3))`,
      selfCheck: 'Plain: accuracy 0.960, precision 0.667, recall 0.800. Balanced: accuracy 0.920, precision 0.455, recall 1.000. The always-no baseline scores 0.933. Balancing buys recall (it finds every very busy day) and pays with precision and accuracy, so the accuracy of the plain model is only 0.027 above the baseline. With only 5 rare days in the test set, treat all of these numbers as rough.',
    },
  ],
};
