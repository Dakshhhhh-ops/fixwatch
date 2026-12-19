"""sqlparse#826: split() keeps a BEGIN TRANSACTION ... END TRANSACTION block in one piece."""
import sys

import sqlparse

sql = 'BEGIN TRANSACTION;\nDELETE FROM a USING b WHERE a.id = b.id;\nINSERT INTO a SELECT * FROM b;\nEND TRANSACTION;'
got = sqlparse.split(sqlparse.format(sql, strip_comments=True, reindent_aligned=True))
if len(got) < 4:
    print(f"BUG: {len(got)} statements instead of 4")
    sys.exit(1)
print(f"FIXED: {len(got)} statements")
