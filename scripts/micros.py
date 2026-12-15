"""python3 scripts/micros.py <USDA SR Legacy ZIP documented in src/nutrients.ts>"""
import csv
import hashlib
import io
import json
import sys
import zipfile
from pathlib import Path

src = Path(__file__).resolve().parents[1] / "src"
archive = Path(sys.argv[1])
if hashlib.sha256(archive.read_bytes()).hexdigest() != "b80817294b8850530aaedf2e515c02593b1824f763a0ff356e5c2081643e6fd0":
    raise ValueError("需要 USDA SR Legacy 2018-04 原始压缩包")
# A (RAE), D, E (alpha-tocopherol), B1, B2, B6, B12, folate (DFE),
# magnesium, phosphorus, zinc, copper, selenium, K1
ids = [1106, 1114, 1109, 1165, 1166, 1175, 1178, 1190, 1090, 1091, 1095, 1098, 1103, 1185]
data = {row["code"]: [None] * len(ids) for row in json.loads((src / "nutri-data.json").read_text())}
with zipfile.ZipFile(archive) as z:
    with z.open("FoodData_Central_sr_legacy_food_csv_2018-04/food_nutrient.csv") as stream:
        for row in csv.DictReader(io.TextIOWrapper(stream, encoding="utf8")):
            code = row["fdc_id"]
            if code in data and int(row["nutrient_id"]) in ids and row["amount"]:
                data[code][ids.index(int(row["nutrient_id"]))] = float(row["amount"])
(src / "micros.json").write_text(json.dumps(data))
