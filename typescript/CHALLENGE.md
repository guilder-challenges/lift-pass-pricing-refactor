# Guilder Challenge: Lift Pass Pricing Refactor

## Overview

A ski resort lift pass pricing API. The code works correctly but is a single messy function with deeply nested conditionals, business logic mixed into route handlers, and no tests. Your job: refactor it into clean architecture, add comprehensive tests, then implement a new feature.

## The Code

`src/prices.ts` — A single Express app with all pricing logic in one GET route handler (~90 lines). It calculates lift pass prices based on:
- **Pass type**: "1jour" (day pass) or "night"
- **Customer age**: Free for <6, discounts for <15 and >64
- **Date**: Monday discount (35% off), no discount on holidays
- Uses SQLite (better-sqlite3) for base prices and holiday dates

## Your Task

### Step 1: Write Characterization Tests
The existing test is a placeholder. Write integration tests that capture ALL current pricing behavior before changing anything. You need tests covering:
- Day pass pricing for each age group (child <6, teen <15, adult, senior >64)
- Night pass pricing for each age group
- Monday discount (35% reduction for day passes)
- Holiday pricing (no Monday discount on holidays)
- Edge cases: no age provided, no date provided

### Step 2: Refactor
Separate the code into clean layers while keeping ALL tests green:
1. **Extract pricing logic** into a pure function/class (no Express, no DB)
2. **Extract data access** into a repository/DAO (separate from business logic)
3. **Keep routes thin** — routes only handle HTTP, delegate to pricing logic
4. **Eliminate the deeply nested if/else** — use early returns, strategy pattern, or lookup tables

### Step 3: Implement New Feature
Add support for requesting prices for **multiple passes at once**:
```
GET /prices?type=1jour&ages=5,15,25,64,65&date=2019-02-18
```
Returns: `{ prices: [{ age: 5, cost: 0 }, { age: 15, cost: 25 }, ...] }`

This should be easy if the refactoring was done well. If it's hard, the refactoring missed the point.

## Constraints
- Do NOT change the existing `/prices` single-pass endpoint behavior
- Use only packages in package.json plus test libraries (add vitest or jest if preferred)
- All tests must pass: `npm test`
- TypeScript must compile: `npm run compile`

## Setup
```bash
cd typescript
npm install
npm test        # Runs the placeholder test (it will fail — that's expected)
npm start       # Starts the server on port 5010
```

No external database required — uses SQLite in-memory for tests, file-based for dev.

## Scoring

| Criterion | Points | How It's Checked |
|-----------|--------|-----------------|
| Build passes (`npm run compile`) | 2 | Exit code 0 |
| All tests pass (`npm test`) | 3 | Exit code 0, test count > 10 |
| Business logic separated from routes | 1 | No pricing calculations in route handlers |
| Data access separated from logic | 1 | Pricing logic doesn't import better-sqlite3 |
| Nested if/else eliminated | 1 | Max nesting depth ≤ 3 in any function |
| Multi-pass endpoint works | 1 | GET /prices with ages param returns array |
| Test coverage > 80% | 1 | Coverage report |
