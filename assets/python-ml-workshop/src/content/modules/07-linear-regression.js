// Workshop module content: plain text only. Code blocks mirror python/snippets/<snippet>.py and outputs are captured by python/run_all.py.
export default {
  id: 'linear-regression',
  title: 'Linear regression: a line, residuals and errors',
  minutes: 12,
  summary: 'Fit a line from visitors to sales, read the slope, and score it with MAE, MSE, RMSE and R2 on days the model has not seen.',
  objectives: [
    'Read an intercept and a slope as a prediction rule.',
    'Compute residuals and explain MAE, MSE, RMSE and R2 in plain words.',
    'Compare a model with the baseline of always guessing the training mean.',
    'Use leftover residual patterns to decide what to add next, without claiming a cause.',
  ],
  blocks: [
    {
      type: 'text',
      id: 'fit-a-line',
      title: 'Fit a line',
      body: `Linear regression finds the straight line \`sales = intercept + slope x visitors\` that has the smallest total squared error on the **training** days. The learned numbers are the whole model. The slope tells you how many euros the prediction rises for each extra visitor, **according to this data**.

Because visitors are missing on 9 days, the simplest honest choice for this module is to drop those rows. That leaves 291 days, split as before with seed 42.`,
      bullets: [
        'sales = intercept + slope x visitors',
        'Chosen to minimise squared error on TRAIN',
        'Slope = euros per extra visitor, in this data',
        'Drop the 9 rows without visitors (simplest)',
      ],
    },
    {
      type: 'code',
      id: 'linreg-code',
      title: 'Fit on train, score on test',
      lang: 'python',
      snippet: '15_linreg_fit',
      code: `import pandas as pd
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import train_test_split

df = pd.read_csv("data/cafe_days.csv").dropna(subset=["morning_visitors"])   # simplest honest choice: drop the 9 gaps
X = df[["morning_visitors"]]
y = df["sales_eur"]
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.25, random_state=42)

model = LinearRegression().fit(X_train, y_train)            # learn a line from TRAIN only
print("sales = intercept + slope * visitors")
print("intercept:", round(model.intercept_, 2), " slope:", round(model.coef_[0], 3))

pred = model.predict(X_test)
mae = mean_absolute_error(y_test, pred)
mse = mean_squared_error(y_test, pred)
print("test MAE :", round(mae, 2), "EUR")
print("test MSE :", round(mse, 1))
print("test RMSE:", round(mse ** 0.5, 2), "EUR")
print("test R2  :", round(r2_score(y_test, pred), 3))

# R2 by hand: 1 - (our squared error) / (squared error of always guessing the TRAIN mean)
ss_res = ((y_test - pred) ** 2).sum()
ss_tot = ((y_test - y_train.mean()) ** 2).sum()
print("R2 by hand:", round(1 - ss_res / ss_tot, 3))
print("MAE if we always guess the train mean:", round(mean_absolute_error(y_test, [y_train.mean()] * len(y_test)), 2))`,
      output: `sales = intercept + slope * visitors
intercept: 85.17  slope: 5.163
test MAE : 61.76 EUR
test MSE : 6048.1
test RMSE: 77.77 EUR
test R2  : 0.825
R2 by hand: 0.826
MAE if we always guess the train mean: 154.1`,
      run: true,
    },
    {
      type: 'diagram',
      id: 'mse-residuals-diagram',
      name: 'mse-residuals',
      caption: 'Residuals are the vertical gaps between actual and predicted values; MSE averages their squares.',
      alt: 'A scatter of points with a fitted line and short vertical segments drawn from each point to the line.',
    },
    {
      type: 'text',
      id: 'metrics',
      title: 'Four ways to say how wrong we are',
      body: `A **residual** is actual minus predicted. From the residuals:

**MAE** is the average size of a miss, in euros: easy to read. **MSE** squares each miss first, so big misses count much more. **RMSE** is the square root of MSE, back in euros. **R2** compares your squared error with the error of always guessing the average: 1 is perfect, 0 is no better than guessing, negative is worse.

In the run, the line misses by 61.76 EUR on average (RMSE 77.77), while always guessing the training mean would miss by 154.1 EUR on average. R2 is 0.825.`,
      bullets: [
        'Residual = actual minus predicted',
        'MAE: average miss, in euros',
        'MSE: squares the misses, punishes big ones',
        'RMSE: square root of MSE, in euros',
        'R2: improvement over guessing the average',
      ],
    },
    {
      type: 'callout',
      id: 'r2-two-values',
      tone: 'tip',
      title: 'Why 0.825 and 0.826?',
      body: 'The script prints R2 from scikit-learn (0.825) and by hand (0.826). They differ because scikit-learn compares with the mean of the **test** days while the hand version compares with the mean of the **training** days, which is the honest "what we knew beforehand" baseline. Small, explainable differences like this are normal; unexplained ones are a bug.',
    },
    {
      type: 'lab',
      id: 'linreg-lab-block',
      labId: 'linreg-lab',
      title: 'Linear regression lab',
      intro: 'Set a line by hand, then compare it with the line fitted on the training days.',
      steps: [
        'Look at the learned intercept and slope and write the prediction rule in words.',
        'Recompute the residual of one row in the arithmetic table by hand.',
        'Move the sliders away, then press "Snap sliders to the best fit". Which metric moves most, and why?',
      ],
      expect: 'No hand-set line beats the fitted line on training squared error. Browser numbers differ a little from the Python run because the lab shuffles with its own routine.',
    },
    {
      type: 'code',
      id: 'residual-code',
      title: 'Look at the residuals, then add promo',
      lang: 'python',
      snippet: '16_residuals',
      code: `import pandas as pd
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LinearRegression
from sklearn.metrics import r2_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline

df = pd.read_csv("data/cafe_days.csv").dropna(subset=["morning_visitors"])
X_train, X_test, y_train, y_test = train_test_split(
    df[["morning_visitors", "promo"]], df["sales_eur"], test_size=0.25, random_state=42)

simple = LinearRegression().fit(X_train[["morning_visitors"]], y_train)
pred = simple.predict(X_test[["morning_visitors"]])
residual = y_test - pred                       # residual = actual - predicted
table = pd.DataFrame({"visitors": X_test["morning_visitors"], "actual": y_test,
                      "predicted": pred.round(1), "residual": residual.round(1)})
print(table.head(5))
print("mean residual on train (always ~0 for a line with an intercept):",
      round((y_train - simple.predict(X_train[["morning_visitors"]])).mean(), 6))

print("mean residual on test, by promo day (a pattern the line missed):")
print(residual.groupby(X_test["promo"]).mean().round(1))

with_promo = make_pipeline(SimpleImputer(strategy="median"), LinearRegression()).fit(X_train, y_train)
print("test R2, visitors only      :", round(r2_score(y_test, pred), 3))
print("test R2, visitors + promo   :", round(r2_score(y_test, with_promo.predict(X_test)), 3))`,
      output: `     visitors  actual  predicted  residual
86      160.0  985.00      911.3      73.7
265     148.0  996.02      849.3     146.7
45      128.0  587.13      746.0    -158.9
182     151.0  900.90      864.8      36.1
148     164.0  992.16      931.9      60.2
mean residual on train (always ~0 for a line with an intercept): -0.0
mean residual on test, by promo day (a pattern the line missed):
promo
0     3.0
1    65.3
Name: sales_eur, dtype: float64
test R2, visitors only      : 0.825
test R2, visitors + promo   : 0.856`,
      run: true,
    },
    {
      type: 'callout',
      id: 'residual-pattern',
      tone: 'why',
      title: 'Residuals show what the model missed',
      body: 'On the training days the mean residual is essentially zero: a line with an intercept always balances itself there. On the **test** days the residuals on promo days average 65.3 EUR against 3.0 on other days, so the visitors-only line underpredicts promo days. Adding `promo` as a second feature lifts test R2 from 0.825 to 0.856. That is evidence that promo carries information, not that it causes sales.',
    },
    {
      type: 'links',
      id: 'linreg-links',
      title: 'Go deeper in the course lessons',
      items: [
        {
          course: 'ai-ml',
          lesson: 'ml-regression',
          label: 'Regression',
          why: 'Linear regression and its metrics in more depth.',
        },
        {
          course: 'practical-math-ml',
          lesson: 'pmm-model-function',
          label: 'A model is a function',
          why: 'The intercept and slope as a function of the input.',
        },
        {
          course: 'practical-math-ml',
          lesson: 'pmm-loss-gradients',
          label: 'Loss and gradients',
          why: 'How squared error turns into a number to minimise.',
        },
        {
          course: 'practical-math-ml',
          lesson: 'pmm-gradient-descent',
          label: 'Gradient descent',
          why: 'Another way to find the same line, step by step.',
        },
      ],
    },
    {
      type: 'quiz',
      id: 'linreg-quiz',
      questions: [
        {
          q: 'The slope is 5.163. How should you read it?',
          choices: [
            'Each extra visitor causes exactly 5.163 EUR more sales',
            'Sales grow 5.163 percent per day',
            'Visitors are 5.163 times sales',
            'In this data, the prediction rises by about 5.16 EUR for each extra visitor',
          ],
          answer: 3,
          explain: 'The slope describes how predictions change along the fitted line. "Causes" claims more than a fit can show; visitors and sales are also both raised by weekends and promos.',
        },
        {
          q: 'Which metric is expressed in euros and punishes a few big misses harder than MAE does?',
          choices: ['MAE', 'RMSE', 'MSE', 'R2'],
          answer: 1,
          explain: 'RMSE squares misses (so big ones weigh more) and then takes the root, returning to euros. MSE also squares but its unit is euros squared; MAE is in euros but treats all misses linearly; R2 has no unit.',
        },
        {
          q: 'Test R2 is 0.825. What does that mean?',
          choices: [
            '82.5 percent of the predictions are exactly right',
            'Visitors cause 82.5 percent of sales',
            'The squared error is far below that of always guessing the average',
            'The model is 82.5 percent accurate',
          ],
          answer: 2,
          explain: 'R2 is about squared error relative to a baseline, not about exact hits (no regression prediction is exactly right). It is not accuracy, and it says nothing about causes.',
        },
        {
          q: 'The line is fitted on training days only. Why score it on the test days?',
          choices: [
            'Training scores flatter the model; test days show how it does on new days',
            'The test days are larger',
            'The test set has fewer gaps',
            'It makes the metrics smaller',
          ],
          answer: 0,
          explain: 'A model has seen its training days, so errors there are optimistic. Only unseen days estimate real performance. The test set is not larger or cleaner; it is simply unseen.',
        },
      ],
    },
    {
      type: 'exercise',
      id: 'linreg-exercise',
      prompt: 'Fit three linear regressions with the same seed-42 split on days that have visitor counts: (1) visitors only, (2) visitors and promo, (3) visitors, promo and is_weekend. Print the test MAE and test R2 of each. Does each extra feature help? Remember the test set may only be used to report, not to pick features.',
      starter: `import pandas as pd
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error, r2_score
from sklearn.model_selection import train_test_split

df = pd.read_csv("data/cafe_days.csv").dropna(subset=["morning_visitors"])
`,
      hints: [
        'Loop over the three lists of column names and rebuild X each time.',
        'Keep `random_state=42` in the split so the three runs use the same days.',
        'The features here were chosen before looking at the test scores, which is what keeps this honest.',
      ],
      solution: `import pandas as pd
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error, r2_score
from sklearn.model_selection import train_test_split

df = pd.read_csv("data/cafe_days.csv").dropna(subset=["morning_visitors"])
for cols in (["morning_visitors"], ["morning_visitors", "promo"], ["morning_visitors", "promo", "is_weekend"]):
    X_train, X_test, y_train, y_test = train_test_split(df[cols], df["sales_eur"], test_size=0.25, random_state=42)
    model = LinearRegression().fit(X_train, y_train)
    pred = model.predict(X_test)
    print(f"{' + '.join(cols):<42} test MAE {mean_absolute_error(y_test, pred):6.2f}   test R2 {r2_score(y_test, pred):.3f}")`,
      selfCheck: 'Test MAE should fall from 61.76 to 56.42 to 55.44 and test R2 should rise from 0.825 to 0.856 to 0.860. The second step helps clearly; the third helps very little, which is a hint not to keep adding features forever.',
    },
  ],
};
