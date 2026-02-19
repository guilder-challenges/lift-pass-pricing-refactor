export interface PriceRequest {
    passType: string;
    age?: number;
    date?: string;
}

export interface PriceCalculationContext {
    basePrice: number;
    age?: number;
    passType: string;
    isHoliday: boolean;
    isMonday: boolean;
}

export class PricingService {
    calculatePrice(request: PriceRequest, basePrice: number, isHolidayFn: (date: Date) => boolean): number {
        // Early return for children under 6 - always free
        if (request.age !== undefined && request.age < 6) {
            return 0;
        }

        const context = this.buildContext(request, basePrice, isHolidayFn);

        if (request.passType === 'night') {
            return this.calculateNightPassPrice(context);
        }

        return this.calculateDayPassPrice(context);
    }

    private buildContext(request: PriceRequest, basePrice: number, isHolidayFn: (date: Date) => boolean): PriceCalculationContext {
        let isHoliday = false;
        let isMonday = false;

        if (request.date) {
            const date = new Date(request.date);
            isHoliday = isHolidayFn(date);
            isMonday = date.getDay() === 1;
        }

        return {
            basePrice,
            age: request.age,
            passType: request.passType,
            isHoliday,
            isMonday
        };
    }

    private calculateNightPassPrice(context: PriceCalculationContext): number {
        // Night passes: no Monday discount
        const ageMultiplier = this.getNightPassAgeMultiplier(context.age);
        return Math.ceil(context.basePrice * ageMultiplier);
    }

    private calculateDayPassPrice(context: PriceCalculationContext): number {
        // Day passes: apply age discount and Monday discount
        const ageMultiplier = this.getDayPassAgeMultiplier(context.age);
        const mondayDiscount = this.getMondayDiscount(context);

        const price = context.basePrice * ageMultiplier * (1 - mondayDiscount / 100);
        return Math.ceil(price);
    }

    private getNightPassAgeMultiplier(age?: number): number {
        if (age === undefined) {
            return 1;
        }

        if (age > 64) {
            return 0.4;
        }

        return 1;
    }

    private getDayPassAgeMultiplier(age?: number): number {
        if (age === undefined) {
            return 1;
        }

        if (age < 15) {
            return 0.7;
        }

        if (age > 64) {
            return 0.75;
        }

        return 1;
    }

    private getMondayDiscount(context: PriceCalculationContext): number {
        // Monday discount only applies to day passes on non-holiday Mondays
        // AND only for adult/senior pricing (not children under 15)
        if (context.isMonday && !context.isHoliday) {
            return 35;
        }

        return 0;
    }
}
