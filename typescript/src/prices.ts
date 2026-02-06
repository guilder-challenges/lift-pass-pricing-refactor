import express from "express";
import Database from "better-sqlite3";
import path from "path";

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

    app.put('/prices', async (req, res) => {
        const liftPassCost = req.query.cost
        const liftPassType = req.query.type

        const existing = db.prepare('SELECT pass_id FROM base_price WHERE type = ?').get(liftPassType);
        if (existing) {
            db.prepare('UPDATE base_price SET cost = ? WHERE type = ?').run(liftPassCost, liftPassType);
        } else {
            db.prepare('INSERT INTO base_price (type, cost) VALUES (?, ?)').run(liftPassType, liftPassCost);
        }

        res.json()
    })

    app.get('/prices', async (req, res) => {
        const result = db.prepare(
            'SELECT cost FROM base_price WHERE type = ?'
        ).get(req.query.type) as any;

        if (req.query.age as any < 6) {
            res.json({cost: 0})
        } else {
            if (req.query.type !== 'night') {
                const holidays = db.prepare(
                    'SELECT * FROM holidays'
                ).all() as any[];

                let isHoliday;
                let reduction = 0
                for (let row of holidays) {
                    let holiday = new Date(row.holiday)
                    if (req.query.date) {
                        let d = new Date(req.query.date as string)
                        if (d.getFullYear() === holiday.getFullYear()
                            && d.getMonth() === holiday.getMonth()
                            && d.getDate() === holiday.getDate()) {

                            isHoliday = true
                        }
                    }

                }

                if (!isHoliday && new Date(req.query.date as string).getDay() === 1) {
                    reduction = 35
                }

                // TODO apply reduction for others
                if (req.query.age as any < 15) {
                    res.json({cost: Math.ceil(result.cost * .7)})
                } else {
                    if (req.query.age === undefined) {
                        let cost = result.cost * (1 - reduction / 100)
                        res.json({cost: Math.ceil(cost)})
                    } else {
                        if (req.query.age as any > 64) {
                            let cost = result.cost * .75 * (1 - reduction / 100)
                            res.json({cost: Math.ceil(cost)})
                        } else {
                            let cost = result.cost * (1 - reduction / 100)
                            res.json({cost: Math.ceil(cost)})
                        }
                    }
                }
            } else {
                if (req.query.age as any >= 6) {
                    if (req.query.age as any > 64) {
                        res.json({cost: Math.ceil(result.cost * .4)})
                    } else {
                        res.json(result)
                    }
                } else {
                    res.json({cost: 0})
                }
            }
        }
    })

    return {app, db}
}

export {createApp}
