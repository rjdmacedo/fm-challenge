/**
 * E2E must not run demo seed (often enabled in a developer `.env`).
 * Set explicit false so dotenv does not repopulate from file on Nest bootstrap.
 */
process.env.SEED_DEMO_USERS = 'false';
process.env.SEED_COOKIES_PER_USER = '0';
