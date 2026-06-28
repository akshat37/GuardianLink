# Contributing to GuardianLink

Thank you for helping make gig delivery riders in India safer.

## Ways to Contribute

- 🐛 Fix bugs
- 🌐 Add translations (currently need: Tamil, Telugu, Kannada, Marathi)
- 📖 Improve documentation
- ✅ Add test coverage
- 🔧 Add features from our roadmap
- 📸 Add app screenshots

## Development Setup

### Prerequisites
- Python 3.11+
- Node.js 20+
- Android Studio Hedgehog or newer
- Docker Desktop
- Git

### Setup steps

1. Fork the repo on GitHub
2. Clone your fork:
   ```bash
   git clone https://github.com/YOUR_USERNAME/guardianlink.git
   cd guardianlink
   ```
3. Follow the Quick Start in [README.md](README.md)
4. Create a branch for your change:
   ```bash
   git checkout -b feat/your-feature-name
   # or
   git checkout -b fix/bug-description
   ```

## Running Tests

```bash
# Backend
cd backend
pytest tests/ -v --asyncio-mode=auto

# Dashboard
cd dashboard
npm run test

# Android
cd android
./gradlew test
```

All tests must pass before submitting a PR.

## Code Style

### Python (Backend)
- Formatter: `black` — run `black app/ tests/` before committing
- Linter: `ruff` — run `ruff check app/ tests/` before committing
- No unused imports, no bare `except:` clauses

### TypeScript (Dashboard)
- ESLint config provided — run `npm run lint` before committing
- Use functional components only
- Name components with PascalCase, hooks with `use` prefix

### Kotlin (Android)
- Follow Android Kotlin style guide
- Run `./gradlew lint` before committing
- Use Kotlin coroutines, not callbacks
- No `!!` operator — use safe calls and elvis operator

## Pull Request Process

1. Ensure all tests pass locally
2. Write tests for any new feature (aim for >80% coverage on new code)
3. Update documentation if you changed behaviour
4. Fill in the PR template completely
5. Request review from a maintainer

## Branch Naming

- `feat/short-description` — new features
- `fix/short-description` — bug fixes
- `docs/short-description` — documentation only
- `test/short-description` — test additions only
- `refactor/short-description` — refactoring without behaviour change

## Good First Issues

Looking for a place to start? Check issues labelled
[`good first issue`](https://github.com/yourusername/guardianlink/issues?q=label%3A"good+first+issue")

Easy contributions:
- Add Tamil/Telugu/Kannada string translations
- Add more unit tests for edge cases
- Improve error messages to be more helpful
- Add app screenshots to README

## Reporting Bugs

Open a GitHub Issue with:
- Android version and device model (for Android bugs)
- Steps to reproduce
- Expected vs actual behaviour
- Logs if available (remove any phone numbers before sharing)
