import express from "express";
import Database from "better-sqlite3";
import path from "path";
import { PriceRepository } from "./repository";
import { PricingService } from "./pricing";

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

    const repository = new PriceRepository(db);
    const pricingService = new PricingService();

    app.put('/prices', async (req, res) => {
        const liftPassCost = req.query.cost as string;
        const liftPassType = req.query.type as string;

        repository.updateBasePrice(liftPassType, parseInt(liftPassCost));

        res.json()
    })

    app.get('/prices', async (req, res) => {
        const passType = req.query.type as string;
        const date = req.query.date as string | undefined;

        const basePrice = repository.getBasePrice(passType);

        if (basePrice === null) {
            return res.status(404).json({ error: 'Pass type not found' });
        }

        // Handle multi-pass request with ages parameter
        if (req.query.ages) {
            const ages = (req.query.ages as string).split(',').map(a => parseInt(a.trim()));
            const prices = ages.map(age => ({
                age,
                cost: pricingService.calculatePrice(
                    { passType, age, date },
                    basePrice,
                    (d) => repository.isHoliday(d)
                )
            }));

            return res.json({ prices });
        }

        // Handle single-pass request with age parameter
        const age = req.query.age ? parseInt(req.query.age as string) : undefined;
        const cost = pricingService.calculatePrice(
            { passType, age, date },
            basePrice,
            (d) => repository.isHoliday(d)
        );

        res.json({ cost });
    })

    return {app, db}
}

export {createApp}
