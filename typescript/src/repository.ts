import Database from "better-sqlite3";

export interface BasePrice {
    type: string;
    cost: number;
}

export interface Holiday {
    holiday: string;
    description: string;
}

export class PriceRepository {
    constructor(private db: Database.Database) {}

    getBasePrice(passType: string): number | null {
        const result = this.db.prepare(
            'SELECT cost FROM base_price WHERE type = ?'
        ).get(passType) as { cost: number } | undefined;

        return result ? result.cost : null;
    }

    getAllHolidays(): Holiday[] {
        return this.db.prepare(
            'SELECT * FROM holidays'
        ).all() as Holiday[];
    }

    isHoliday(date: Date): boolean {
        const holidays = this.getAllHolidays();

        for (let row of holidays) {
            const holiday = new Date(row.holiday);
            if (date.getFullYear() === holiday.getFullYear()
                && date.getMonth() === holiday.getMonth()
                && date.getDate() === holiday.getDate()) {
                return true;
            }
        }

        return false;
    }

    updateBasePrice(passType: string, cost: number): void {
        const existing = this.db.prepare('SELECT pass_id FROM base_price WHERE type = ?').get(passType);
        if (existing) {
            this.db.prepare('UPDATE base_price SET cost = ? WHERE type = ?').run(cost, passType);
        } else {
            this.db.prepare('INSERT INTO base_price (type, cost) VALUES (?, ?)').run(passType, cost);
        }
    }
}
