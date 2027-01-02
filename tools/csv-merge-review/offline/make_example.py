"""Create a new folder of synthetic inputs for the offline merger."""
import argparse
from pathlib import Path
from openpyxl import Workbook

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('folder', type=Path, help='New folder to create')
args = parser.parse_args()
args.folder.mkdir(parents=False, exist_ok=False)
(args.folder/'january.csv').write_text('client,total\nAda,10\nBo,20\n', encoding='utf-8')
book = Workbook()
sheet = book.active
sheet.title = 'February'
sheet.append(['Customer', 'Amount', 'Region'])
sheet.append(['Ada', 10, None])
sheet.append(['Cy', 30, 'East'])
book.save(args.folder/'february.xlsx')
print('Created synthetic inputs in', args.folder)
