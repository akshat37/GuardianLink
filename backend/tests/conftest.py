import pytest
import pytest_asyncio
from httpx import AsyncClient, ASGITransport
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession

from app.main import app
from app.database import Base, get_db
from app.models.user import User
from app.services.auth_service import create_jwt

TEST_DATABASE_URL = "sqlite+aiosqlite:///:memory:"


@pytest_asyncio.fixture
async def engine():
    eng = create_async_engine(TEST_DATABASE_URL, echo=False)
    async with eng.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield eng
    async with eng.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
    await eng.dispose()


@pytest_asyncio.fixture
async def db(engine):
    TestSession = async_sessionmaker(bind=engine, class_=AsyncSession, expire_on_commit=False)
    async with TestSession() as session:
        yield session


@pytest_asyncio.fixture
async def client(db):
    async def override_get_db():
        yield db

    app.dependency_overrides[get_db] = override_get_db
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac
    app.dependency_overrides.clear()


@pytest_asyncio.fixture
async def rider_user(db):
    user = User(phone="+919876543210", name="Test Rider", role="rider")
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return user


@pytest_asyncio.fixture
async def family_user(db):
    user = User(phone="+919876543211", name="Test Family", role="family")
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return user


@pytest.fixture
def rider_token(rider_user):
    return create_jwt(str(rider_user.id), rider_user.phone, rider_user.role)


@pytest.fixture
def family_token(family_user):
    return create_jwt(str(family_user.id), family_user.phone, family_user.role)


@pytest.fixture
def rider_auth_headers(rider_token):
    return {"Authorization": f"Bearer {rider_token}"}


@pytest.fixture
def family_auth_headers(family_token):
    return {"Authorization": f"Bearer {family_token}"}
