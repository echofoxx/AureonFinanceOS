import csv
import io
from datetime import datetime, timezone

from sqlalchemy.orm import Session
from sqlalchemy import delete

from . import models

# TSP.gov's own share-price-history page (https://www.tsp.gov/share-price-history/)
# is client-side rendered and calls an internal API we can't reliably verify or
# pin to from here. Rather than guess at a scraping endpoint and risk silently
# breaking, this cache is populated the same trustworthy way Credit Report
# import already works in this app: the user (or a scheduled script they
# control) downloads the official CSV from that page and imports it here.
# That keeps the data source authoritative and the import mechanism honest.

KNOWN_FUNDS = {"G Fund", "F Fund", "C Fund", "S Fund", "I Fund",
               "L Income", "L 2030", "L 2035", "L 2040", "L 2045",
               "L 2050", "L 2055", "L 2060", "L 2065", "L 2070", "L 2075"}


def parse_tsp_csv(text: str):
    """Parses the CSV format TSP.gov's share-price-history page exports:
    a Date column plus one column per fund. Returns a list of
    {symbol, date, close} rows ready to cache."""
    reader = csv.DictReader(io.StringIO(text.strip()))
    rows = []
    if not reader.fieldnames:
        return rows
    date_field = next((f for f in reader.fieldnames if "date" in f.lower()), reader.fieldnames[0])
    fund_fields = [f for f in reader.fieldnames if f != date_field]
    for raw in reader:
        date_val = (raw.get(date_field) or "").strip()
        if not date_val:
            continue
        for fund in fund_fields:
            price_raw = (raw.get(fund) or "").strip().replace("$", "").replace(",", "")
            if not price_raw:
                continue
            try:
                price = float(price_raw)
            except ValueError:
                continue
            rows.append({"symbol": fund.strip(), "date": date_val, "close": price})
    return rows


def import_tsp_prices(db: Session, csv_text: str) -> int:
    rows = parse_tsp_csv(csv_text)
    imported = 0
    for r in rows:
        existing = db.query(models.MarketDataPoint).filter(
            models.MarketDataPoint.symbol == r["symbol"],
            models.MarketDataPoint.date == r["date"],
        ).first()
        if existing:
            existing.close = r["close"]
            existing.fetched_at = datetime.now(timezone.utc)
        else:
            db.add(models.MarketDataPoint(
                symbol=r["symbol"], date=r["date"], close=r["close"],
                fetched_at=datetime.now(timezone.utc),
            ))
            imported += 1
    db.commit()
    return imported


def get_tsp_prices(db: Session, funds=None):
    q = db.query(models.MarketDataPoint)
    if funds:
        q = q.filter(models.MarketDataPoint.symbol.in_(funds))
    rows = q.order_by(models.MarketDataPoint.symbol, models.MarketDataPoint.date).all()
    by_symbol = {}
    for r in rows:
        by_symbol.setdefault(r.symbol, []).append({"date": r.date, "close": r.close})
    return by_symbol


def get_market_events(db: Session):
    return [{
        "date": e.date, "label": e.label, "category": e.category, "description": e.description,
    } for e in db.query(models.MarketEvent).order_by(models.MarketEvent.date.asc())]


DEFAULT_MARKET_EVENTS = [
    {"date": "1987-10-19", "label": "Black Monday", "category": "crash",
     "description": "Single-day global market crash; the Dow fell ~22% in one session."},
    {"date": "2000-03-10", "label": "Dot-com peak", "category": "bubble",
     "description": "Nasdaq peaked before a ~78% decline through 2002 as the dot-com bubble unwound."},
    {"date": "2008-09-15", "label": "Lehman Brothers collapse", "category": "crash",
     "description": "Marked the acute phase of the 2008 global financial crisis."},
    {"date": "2020-02-19", "label": "COVID-19 market peak", "category": "crash",
     "description": "Markets peaked before a ~34% drop over the following month as the pandemic began."},
    {"date": "2020-03-23", "label": "COVID-19 market bottom", "category": "recovery",
     "description": "Market bottom of the COVID crash, followed by a rapid recovery."},
    {"date": "2022-01-03", "label": "2022 rate-hike bear market begins", "category": "bear",
     "description": "Markets peaked before a ~25% decline as the Fed began an aggressive rate-hike cycle."},
]


def ensure_default_market_events(db: Session):
    if db.query(models.MarketEvent).count() > 0:
        return
    for e in DEFAULT_MARKET_EVENTS:
        db.add(models.MarketEvent(**e))
    db.commit()
