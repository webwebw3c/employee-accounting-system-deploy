import os
import sqlite3
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BACKEND_ENV = ROOT / 'backend' / '.env'
SCHEMA_SQL = ROOT / 'database' / 'schema.sql'
SEED_SQL = ROOT / 'database' / 'seed.sql'


def load_database_path() -> Path:
    env_content = BACKEND_ENV.read_text(encoding='utf-8')
    db_url = None
    for line in env_content.splitlines():
        line = line.strip()
        if line.startswith('DATABASE_URL='):
            db_url = line.split('=', 1)[1].strip().strip('"')
            break

    if not db_url or not db_url.startswith('file:'):
        raise RuntimeError('DATABASE_URL в backend/.env должен быть в формате file:<path>')

    raw_path = db_url[5:]
    return Path(raw_path)


def main() -> None:
    db_path = load_database_path()
    db_path.parent.mkdir(parents=True, exist_ok=True)

    schema_sql = SCHEMA_SQL.read_text(encoding='utf-8')
    seed_sql = SEED_SQL.read_text(encoding='utf-8')

    with sqlite3.connect(db_path) as conn:
        conn.executescript(schema_sql)
        conn.executescript(seed_sql)
        conn.commit()

    print(f'Database initialized: {db_path}')


if __name__ == '__main__':
    main()
