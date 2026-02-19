import { PricingRepository } from "./PricingRepository";

export interface PriceRequest {
    type: string;
    age?: number;
    date?: Date;
}

export interface PriceResult {
    cost: number;
}

export interface MultiPassPriceResult {
    age: number;
    cost: number;
}

export class PricingService {
    constructor(private repository: PricingRepository) {}

    calculatePrice(request: PriceRequest): PriceResult {
        const basePrice = this.repository.getBasePrice(request.type);

        if (basePrice === null) {
            throw new Error(`Unknown pass type: ${request.type}`);
        }

        // Free for children under 6
        if (request.age !== undefined && request.age < 6) {
            return { cost: 0 };
        }

        // Night pass pricing
        if (request.type === 'night') {
            return this.calculateNightPassPrice(basePrice, request.age);
        }

        // Day pass pricing
        return this.calculateDayPassPrice(basePrice, request.age, request.date);
    }

    private calculateNightPassPrice(basePrice: number, age?: number): PriceResult {
        if (age === undefined || age <= 64) {
            return { cost: basePrice };
        }

        // Seniors over 64 get 60% discount
        return { cost: Math.ceil(basePrice * 0.4) };
    }

    private calculateDayPassPrice(basePrice: number, age?: number, date?: Date): PriceResult {
        const mondayReduction = this.getMondayReduction(date);

        // Children under 15 get 30% discount (no Monday discount)
        if (age !== undefined && age < 15) {
            return { cost: Math.ceil(basePrice * 0.7) };
        }

        // Seniors over 64 get 25% discount plus Monday discount
        if (age !== undefined && age > 64) {
            const cost = basePrice * 0.75 * (1 - mondayReduction / 100);
            return { cost: Math.ceil(cost) };
        }

        // Adults (or no age) get full price with Monday discount
        const cost = basePrice * (1 - mondayReduction / 100);
        return { cost: Math.ceil(cost) };
    }

    private getMondayReduction(date?: Date): number {
        if (!date) {
            return 0;
        }

        // Check if it's a Monday
        if (date.getDay() !== 1) {
            return 0;
        }

        // Check if it's a holiday
        if (this.isHoliday(date)) {
            return 0;
        }

        return 35;
    }

    private isHoliday(date: Date): boolean {
        const holidays = this.repository.getHolidays();

        return holidays.some(holiday =>
            holiday.getFullYear() === date.getFullYear() &&
            holiday.getMonth() === date.getMonth() &&
            holiday.getDate() === date.getDate()
        );
    }

    calculatePricesForMultipleAges(type: string, ages: number[], date?: Date): MultiPassPriceResult[] {
        return ages.map(age => {
            const result = this.calculatePrice({ type, age, date });
            return { age, cost: result.cost };
        });
    }
}
