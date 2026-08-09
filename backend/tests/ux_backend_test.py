from datetime import datetime, timezone
from types import SimpleNamespace

import pytest
from pydantic import ValidationError
from sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine

from backend import models, schemas
from backend.crud.heart_records import get_heart_records_page
from backend.routers.leaderboard import get_leaderboard
from backend.routers.settings import GlobalSettings, NotificationSettings


def test_heart_schema_normalizes_reason_and_validates_ids():
    heart = schemas.HeartRecordCreate(
        giver_id=1,
        recipient_id=2,
        reason="  Great collaboration  ",
        value="support",
    )
    assert heart.reason == "Great collaboration"
    assert heart.value is models.ValueEnum.SUPPORT

    with pytest.raises(ValidationError):
        schemas.HeartRecordCreate(
            giver_id=0,
            recipient_id=2,
            reason="Valid",
            value="Support",
        )


def test_settings_validation_rejects_invalid_dependent_values():
    with pytest.raises(ValidationError):
        GlobalSettings(hearts_per_person_weekly_limit=-1)
    with pytest.raises(ValidationError):
        NotificationSettings(
            post_leaderboard_to_channel=True,
            leaderboard_channel_id=None,
        )


@pytest.mark.asyncio
async def test_feed_filtering_and_pagination():
    engine = create_async_engine("sqlite+aiosqlite:///:memory:")
    async with engine.begin() as connection:
        await connection.run_sync(models.Base.metadata.create_all)

    session_factory = async_sessionmaker(engine, expire_on_commit=False)
    async with session_factory() as session:
        giver = models.User(name="Alex", email="alex@example.com")
        recipient = models.User(name="Blair", email="blair@example.com")
        session.add_all([giver, recipient])
        await session.flush()
        session.add_all(
            [
                models.HeartRecord(
                    giver_id=giver.id,
                    recipient_id=recipient.id,
                    reason="One",
                    value=models.ValueEnum.SUPPORT,
                ),
                models.HeartRecord(
                    giver_id=giver.id,
                    recipient_id=recipient.id,
                    reason="Two",
                    value=models.ValueEnum.MASTERY,
                ),
            ]
        )
        await session.commit()

        records, total = await get_heart_records_page(
            session,
            skip=0,
            limit=1,
            value=models.ValueEnum.SUPPORT,
        )
        assert total == 1
        assert len(records) == 1
        assert records[0].reason == "One"

    await engine.dispose()


class _Result:
    def __init__(self, *, scalar=None, rows=None):
        self._scalar = scalar
        self._rows = rows or []

    def scalar(self):
        return self._scalar

    def all(self):
        return self._rows


class _LeaderboardSession:
    def __init__(self):
        self.calls = 0

    async def execute(self, _query):
        self.calls += 1
        if self.calls == 1:
            return _Result(scalar=3)
        return _Result(
            rows=[
                SimpleNamespace(
                    id=1,
                    name="Alex",
                    email="alex@example.com",
                    team="Product",
                    role="Developer",
                    heart_count=4,
                ),
                SimpleNamespace(
                    id=2,
                    name="Blair",
                    email="blair@example.com",
                    team="Product",
                    role="Designer",
                    heart_count=4,
                ),
                SimpleNamespace(
                    id=3,
                    name="Casey",
                    email="casey@example.com",
                    team="Support",
                    role="Advisor",
                    heart_count=2,
                ),
            ]
        )


@pytest.mark.asyncio
async def test_leaderboard_uses_competition_ranking_for_ties():
    response = await get_leaderboard(
        timeframe="all",
        heart_type="received",
        team=None,
        department=None,
        include_zero=False,
        limit=10,
        db=_LeaderboardSession(),
    )
    assert [entry["rank"] for entry in response["leaderboard"]] == [1, 1, 3]
    assert response["total_eligible_users"] == 3
    assert response["displayed_users"] == 3
    assert datetime.fromisoformat(response["generated_at"]).tzinfo == timezone.utc
