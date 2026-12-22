visitors = 142            # int: a whole number
sales = 809.6             # float: a number with a decimal part
weekday = "Sun"           # str: text
is_busy = sales >= 800    # bool: True or False

print(type(visitors).__name__, type(sales).__name__, type(weekday).__name__, type(is_busy).__name__)
print("sales per visitor:", round(sales / visitors, 2))
print("whole-number division:", 142 // 10, "remainder:", 142 % 10)
print("'5' + '5' =", "5" + "5", "  but  5 + 5 =", 5 + 5)
print(f"{weekday}: {visitors} visitors, {sales:.2f} EUR, busy={is_busy}")
print(int("12") + 1, float("3.5") * 2, str(7) + " days")
