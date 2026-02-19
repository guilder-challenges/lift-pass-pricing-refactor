import express from "express";
import Database from "better-sqlite3";
import path from "path";
import { SqlitePricingRepository } from "./PricingRepository";
import { PricingService } from "./PricingService";

async function createApp() {
    const app = express()

    const dbPath = process.env.DB_PATH || path.join(__dirname, '..', 'lift_pass.db');
    const db = new Database(dbPath);
    db.pragma('journal_mode = WAL');

    // Initialize database
    db.exec(`
        CREATE TABLE IF NOT EXISTS base_price (
            pass_id INTEGER PRIMARY KEY AUTOINCREMENT,
            type TEXT NOT NULL UNIQUE,
            cost INTEGER NOT NULL
        );
        CREATE TABLE IF NOT EXISTS holidays (
            holiday DATE NOT NULL PRIMARY KEY,
            description TEXT NOT NULL
        );
    `);

    // Seed data if empty
    const count = db.prepare('SELECT count(*) as c FROM base_price').get() as any;
    if (count.c === 0) {
        db.exec(`
            INSERT INTO base_price (type, cost) VALUES ('1jour', 35);
            INSERT INTO base_price (type, cost) VALUES ('night', 19);
            INSERT INTO holidays (holiday, description) VALUES ('2019-02-18', 'winter');
            INSERT INTO holidays (holiday, description) VALUES ('2019-02-25', 'winter');
            INSERT INTO holidays (holiday, description) VALUES ('2019-03-04', 'winter');
        `);
    }

    // Initialize repository and service
    const repository = new SqlitePricingRepository(db);
    const pricingService = new PricingService(repository);

    app.put('/prices', async (req, res) => {
        const liftPassCost = req.query.cost as string;
        const liftPassType = req.query.type as string;

        if (repository.basePriceExists(liftPassType)) {
            repository.updateBasePrice(liftPassType, parseInt(liftPassCost));
        } else {
            repository.insertBasePrice(liftPassType, parseInt(liftPassCost));
        }

        res.json()
    })

    app.get('/prices', async (req, res) => {
        const type = req.query.type as string;
        const ageParam = req.query.age as string | undefined;
        const agesParam = req.query.ages as string | undefined;
        const dateParam = req.query.date as string | undefined;

        const date = dateParam ? new Date(dateParam) : undefined;

        try {
            // Check if multiple ages are requested
            if (agesParam) {
                const ages = agesParam.split(',').map(a => parseInt(a.trim()));
                const prices = pricingService.calculatePricesForMultipleAges(type, ages, date);
                res.json({ prices });
            } else {
                // Single age request (original behavior)
                const age = ageParam !== undefined ? parseInt(ageParam) : undefined;
                const result = pricingService.calculatePrice({ type, age, date });
                res.json(result);
            }
        } catch (error) {
            res.status(400).json({ error: (error as Error).message });
        }
    })

    return {app, db}
}

export {createApp}
