import Database from "better-sqlite3";

export interface BasePriceData {
    cost: number;
}

export interface HolidayData {
    holiday: string;
    description: string;
}

export interface PricingRepository {
    getBasePrice(type: string): number | null;
    getHolidays(): Date[];
    updateBasePrice(type: string, cost: number): void;
    insertBasePrice(type: string, cost: number): void;
    basePriceExists(type: string): boolean;
}

export class SqlitePricingRepository implements PricingRepository {
    constructor(private db: Database.Database) {}

    getBasePrice(type: string): number | null {
        const result = this.db.prepare(
            'SELECT cost FROM base_price WHERE type = ?'
        ).get(type) as BasePriceData | undefined;

        return result ? result.cost : null;
    }

    getHolidays(): Date[] {
        const holidays = this.db.prepare(
            'SELECT * FROM holidays'
        ).all() as HolidayData[];

        return holidays.map(row => new Date(row.holiday));
    }

    updateBasePrice(type: string, cost: number): void {
        this.db.prepare('UPDATE base_price SET cost = ? WHERE type = ?').run(cost, type);
    }

    insertBasePrice(type: string, cost: number): void {
        this.db.prepare('INSERT INTO base_price (type, cost) VALUES (?, ?)').run(type, cost);
    }

    basePriceExists(type: string): boolean {
        const result = this.db.prepare('SELECT pass_id FROM base_price WHERE type = ?').get(type);
        return !!result;
    }
}
