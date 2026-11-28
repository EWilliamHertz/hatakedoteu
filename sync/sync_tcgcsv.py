#!/usr/bin/env python3
"""Daily TCGCSV catalog & market-pricing sync script for Hatake.eu."""

import argparse
import concurrent.futures
import datetime
import json
import os
import sqlite3
import sys
import time
import urllib.error
import urllib.request

BASE_URL = "https://tcgcsv.com/tcgplayer"
DEFAULT_CATEGORIES = [1, 2, 3, 16, 20, 24, 27, 62, 63, 68, 71, 77, 79, 81, 89]
USER_AGENT = "HatakeEU-CatalogSync/1.0 (+https://hatake.eu)"


def utc_now_iso() -> str:
    return datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def utc_today() -> str:
    return datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d")


def fetch_json(url: str, retries: int = 3) -> dict | None:
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    for attempt in range(1, retries + 1):
        try:
            with urllib.request.urlopen(req, timeout=25) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except urllib.error.HTTPError as err:
            if err.code == 404:
                return None
            if attempt == retries:
                raise
            time.sleep(0.8 * attempt)
        except Exception:
            if attempt == retries:
                raise
            time.sleep(0.8 * attempt)
    return None


def init_db(conn: sqlite3.Connection) -> None:
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute("PRAGMA synchronous=NORMAL;")
    conn.executescript(
        """
        CREATE TABLE IF NOT EXISTS categories (
            category_id INTEGER PRIMARY KEY,
            name TEXT NOT NULL,
            display_name TEXT,
            seo_name TEXT,
            popularity INTEGER DEFAULT 0,
            is_direct INTEGER DEFAULT 0,
            modified_on TEXT,
            synced_at TEXT
        );

        CREATE TABLE IF NOT EXISTS groups (
            group_id INTEGER PRIMARY KEY,
            category_id INTEGER NOT NULL,
            name TEXT NOT NULL,
            abbreviation TEXT,
            is_supplemental INTEGER DEFAULT 0,
            published_on TEXT,
            modified_on TEXT,
            synced_at TEXT
        );

        CREATE TABLE IF NOT EXISTS products (
            product_id INTEGER PRIMARY KEY,
            category_id INTEGER NOT NULL,
            group_id INTEGER NOT NULL,
            name TEXT NOT NULL,
            clean_name TEXT,
            image_url TEXT,
            url TEXT,
            modified_on TEXT,
            extended_json TEXT,
            synced_at TEXT
        );

        CREATE TABLE IF NOT EXISTS prices (
            product_id INTEGER NOT NULL,
            sub_type_name TEXT NOT NULL,
            low_price REAL,
            mid_price REAL,
            high_price REAL,
            market_price REAL,
            direct_low_price REAL,
            updated_at TEXT,
            PRIMARY KEY (product_id, sub_type_name)
        );

        CREATE TABLE IF NOT EXISTS price_history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            product_id INTEGER NOT NULL,
            sub_type_name TEXT NOT NULL,
            market_price REAL,
            low_price REAL,
            recorded_date TEXT NOT NULL,
            UNIQUE (product_id, sub_type_name, recorded_date)
        );

        CREATE TABLE IF NOT EXISTS sync_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            started_at TEXT NOT NULL,
            finished_at TEXT,
            status TEXT NOT NULL,
            categories_synced INTEGER DEFAULT 0,
            groups_synced INTEGER DEFAULT 0,
            products_synced INTEGER DEFAULT 0,
            prices_synced INTEGER DEFAULT 0,
            notes TEXT
        );

        CREATE INDEX IF NOT EXISTS idx_groups_category ON groups(category_id);
        CREATE INDEX IF NOT EXISTS idx_products_cat_grp ON products(category_id, group_id);
        CREATE INDEX IF NOT EXISTS idx_products_name ON products(name);
        CREATE INDEX IF NOT EXISTS idx_products_clean_name ON products(clean_name);
        CREATE INDEX IF NOT EXISTS idx_prices_market ON prices(market_price);
        CREATE INDEX IF NOT EXISTS idx_history_prod ON price_history(product_id, recorded_date);
        """
    )
    conn.commit()


def fetch_group_bundle(category_id: int, group_id: int) -> tuple[int, int, list, list]:
    products_data = fetch_json(f"{BASE_URL}/{category_id}/{group_id}/products")
    prices_data = fetch_json(f"{BASE_URL}/{category_id}/{group_id}/prices")
    products = (products_data or {}).get("results") or []
    prices = (prices_data or {}).get("results") or []
    return category_id, group_id, products, prices


def main() -> int:
    parser = argparse.ArgumentParser(description="Sync TCGCSV catalogue into SQLite")
    default_db = os.path.join(
        os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
        "data",
        "tcgcsv.db",
    )
    parser.add_argument("--db", default=default_db, help="Path to SQLite database")
    parser.add_argument(
        "--categories",
        default=",".join(str(c) for c in DEFAULT_CATEGORIES),
        help="Comma-separated category IDs to sync products/prices for",
    )
    parser.add_argument("--all", action="store_true", help="Sync all categories")
    parser.add_argument("--limit-groups", type=int, default=0, help="Limit groups per category (0 = all)")
    parser.add_argument("--workers", type=int, default=10, help="Concurrent HTTP workers")
    args = parser.parse_args()

    os.makedirs(os.path.dirname(os.path.abspath(args.db)), exist_ok=True)
    conn = sqlite3.connect(args.db, timeout=60)
    init_db(conn)

    started_at = utc_now_iso()
    today = utc_today()
    cur = conn.cursor()
    cur.execute(
        "INSERT INTO sync_logs (started_at, status, notes) VALUES (?, 'running', ?)",
        (started_at, "all" if args.all else f"categories={args.categories}"),
    )
    log_id = cur.lastrowid
    conn.commit()

    try:
        print(f"[{started_at}] Fetching categories from {BASE_URL}/categories ...")
        cat_payload = fetch_json(f"{BASE_URL}/categories")
        all_categories = (cat_payload or {}).get("results") or []
        now = utc_now_iso()

        conn.executemany(
            """
            INSERT INTO categories (category_id, name, display_name, seo_name, popularity, is_direct, modified_on, synced_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(category_id) DO UPDATE SET
                name=excluded.name,
                display_name=excluded.display_name,
                seo_name=excluded.seo_name,
                popularity=excluded.popularity,
                is_direct=excluded.is_direct,
                modified_on=excluded.modified_on,
                synced_at=excluded.synced_at
            """,
            [
                (
                    c["categoryId"],
                    c.get("name", ""),
                    c.get("displayName", c.get("name", "")),
                    c.get("seoCategoryName", ""),
                    int(c.get("popularity") or 0),
                    1 if c.get("isDirect") else 0,
                    c.get("modifiedOn"),
                    now,
                )
                for c in all_categories
            ],
        )
        conn.commit()

        if args.all:
            target_cat_ids = [c["categoryId"] for c in all_categories]
        else:
            target_cat_ids = [int(x.strip()) for x in args.categories.split(",") if x.strip()]

        print(f"Syncing groups for {len(target_cat_ids)} categories...")
        group_tasks: list[tuple[int, int]] = []
        total_groups = 0

        for cat_id in target_cat_ids:
            grp_payload = fetch_json(f"{BASE_URL}/{cat_id}/groups")
            groups = (grp_payload or {}).get("results") or []
            if args.limit_groups > 0:
                groups = sorted(groups, key=lambda g: g.get("publishedOn") or "", reverse=True)[: args.limit_groups]

            conn.executemany(
                """
                INSERT INTO groups (group_id, category_id, name, abbreviation, is_supplemental, published_on, modified_on, synced_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(group_id) DO UPDATE SET
                    category_id=excluded.category_id,
                    name=excluded.name,
                    abbreviation=excluded.abbreviation,
                    is_supplemental=excluded.is_supplemental,
                    published_on=excluded.published_on,
                    modified_on=excluded.modified_on,
                    synced_at=excluded.synced_at
                """,
                [
                    (
                        g["groupId"],
                        cat_id,
                        g.get("name", ""),
                        g.get("abbreviation", ""),
                        1 if g.get("isSupplemental") else 0,
                        g.get("publishedOn"),
                        g.get("modifiedOn"),
                        now,
                    )
                    for g in groups
                ],
            )
            total_groups += len(groups)
            for g in groups:
                group_tasks.append((cat_id, g["groupId"]))
        conn.commit()

        print(f"Fetching products & prices for {len(group_tasks)} groups using {args.workers} workers...")
        total_products = 0
        total_prices = 0
        failed_groups = 0

        with concurrent.futures.ThreadPoolExecutor(max_workers=args.workers) as executor:
            futures = {
                executor.submit(fetch_group_bundle, cat_id, grp_id): (cat_id, grp_id)
                for cat_id, grp_id in group_tasks
            }
            completed = 0
            for future in concurrent.futures.as_completed(futures):
                completed += 1
                cat_id, grp_id = futures[future]
                try:
                    _, _, products, prices = future.result()
                except Exception as exc:
                    failed_groups += 1
                    print(f"  [warn] group {cat_id}/{grp_id} failed: {exc}", file=sys.stderr)
                    continue

                if products:
                    conn.executemany(
                        """
                        INSERT INTO products (product_id, category_id, group_id, name, clean_name, image_url, url, modified_on, extended_json, synced_at)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                        ON CONFLICT(product_id) DO UPDATE SET
                            category_id=excluded.category_id,
                            group_id=excluded.group_id,
                            name=excluded.name,
                            clean_name=excluded.clean_name,
                            image_url=excluded.image_url,
                            url=excluded.url,
                            modified_on=excluded.modified_on,
                            extended_json=excluded.extended_json,
                            synced_at=excluded.synced_at
                        """,
                        [
                            (
                                p["productId"],
                                p.get("categoryId", cat_id),
                                p.get("groupId", grp_id),
                                p.get("name", ""),
                                p.get("cleanName", ""),
                                p.get("imageUrl", ""),
                                p.get("url", ""),
                                p.get("modifiedOn"),
                                json.dumps(p.get("extendedData") or []),
                                now,
                            )
                            for p in products
                        ],
                    )
                    total_products += len(products)

                if prices:
                    conn.executemany(
                        """
                        INSERT INTO prices (product_id, sub_type_name, low_price, mid_price, high_price, market_price, direct_low_price, updated_at)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                        ON CONFLICT(product_id, sub_type_name) DO UPDATE SET
                            low_price=excluded.low_price,
                            mid_price=excluded.mid_price,
                            high_price=excluded.high_price,
                            market_price=excluded.market_price,
                            direct_low_price=excluded.direct_low_price,
                            updated_at=excluded.updated_at
                        """,
                        [
                            (
                                pr["productId"],
                                pr.get("subTypeName") or "Normal",
                                pr.get("lowPrice"),
                                pr.get("midPrice"),
                                pr.get("highPrice"),
                                pr.get("marketPrice"),
                                pr.get("directLowPrice"),
                                now,
                            )
                            for pr in prices
                        ],
                    )
                    conn.executemany(
                        """
                        INSERT INTO price_history (product_id, sub_type_name, market_price, low_price, recorded_date)
                        VALUES (?, ?, ?, ?, ?)
                        ON CONFLICT(product_id, sub_type_name, recorded_date) DO UPDATE SET
                            market_price=excluded.market_price,
                            low_price=excluded.low_price
                        """,
                        [
                            (
                                pr["productId"],
                                pr.get("subTypeName") or "Normal",
                                pr.get("marketPrice"),
                                pr.get("lowPrice"),
                                today,
                            )
                            for pr in prices
                            if pr.get("marketPrice") is not None or pr.get("lowPrice") is not None
                        ],
                    )
                    total_prices += len(prices)

                if completed % 50 == 0 or completed == len(group_tasks):
                    conn.commit()
                    print(f"  Progress: {completed}/{len(group_tasks)} groups | products={total_products} prices={total_prices}")

        finished_at = utc_now_iso()
        conn.execute(
            """
            UPDATE sync_logs
            SET finished_at=?, status='success', categories_synced=?, groups_synced=?, products_synced=?, prices_synced=?, notes=?
            WHERE id=?
            """,
            (
                finished_at,
                len(target_cat_ids),
                total_groups,
                total_products,
                total_prices,
                f"failed_groups={failed_groups}",
                log_id,
            ),
        )
        conn.commit()
        print(f"[{finished_at}] Sync complete: categories={len(target_cat_ids)}, groups={total_groups}, products={total_products}, prices={total_prices}")
        return 0
    except Exception as exc:
        conn.execute(
            "UPDATE sync_logs SET finished_at=?, status='error', notes=? WHERE id=?",
            (utc_now_iso(), str(exc), log_id),
        )
        conn.commit()
        print(f"Sync failed: {exc}", file=sys.stderr)
        return 1
    finally:
        conn.close()


if __name__ == "__main__":
    raise SystemExit(main())
