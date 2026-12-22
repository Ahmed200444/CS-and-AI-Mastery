days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
sales = [719.93, 745.43, 610.98, 662.21, 679.02, 643.73, 809.6]  # the first week of the file

print("how many:", len(sales), " first:", sales[0], " last:", sales[-1])
print("Tue and Wed:", sales[1:3])

week = dict(zip(days, sales))          # a dict maps a key to a value
print("Sat ->", week["Sat"])
print("best day:", max(week, key=week.get))

big = [s for s in sales if s >= 700]   # list comprehension = a loop that builds a list
print("days at or above 700:", len(big), big)
print("average:", round(sum(sales) / len(sales), 2))
