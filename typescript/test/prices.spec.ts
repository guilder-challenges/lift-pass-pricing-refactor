import {createApp} from "../src/prices"
import request from 'supertest'
import {expect} from 'chai';

describe('prices', () => {

    let app: any, db: any

    beforeEach(async () => {
        process.env.DB_PATH = ':memory:';
        ({app, db} = await createApp())
    });

    afterEach(async () => {
        db.close()
    });

    describe('Day pass (1jour) pricing', () => {
        it('returns 0 for children under 6', async () => {
            const {body} = await request(app)
                .get('/prices?type=1jour&age=5')

            expect(body.cost).equal(0)
        });

        it('returns 70% price for children aged 6-14', async () => {
            const {body} = await request(app)
                .get('/prices?type=1jour&age=10')

            // Base price is 35, 70% = 24.5, ceiling = 25
            expect(body.cost).equal(25)
        });

        it('returns 70% price for age 14', async () => {
            const {body} = await request(app)
                .get('/prices?type=1jour&age=14')

            expect(body.cost).equal(25)
        });

        it('returns full price for adults aged 15-64', async () => {
            const {body} = await request(app)
                .get('/prices?type=1jour&age=30')

            expect(body.cost).equal(35)
        });

        it('returns full price for age 15', async () => {
            const {body} = await request(app)
                .get('/prices?type=1jour&age=15')

            expect(body.cost).equal(35)
        });

        it('returns 75% price for seniors over 64', async () => {
            const {body} = await request(app)
                .get('/prices?type=1jour&age=65')

            // Base price is 35, 75% = 26.25, ceiling = 27
            expect(body.cost).equal(27)
        });

        it('returns full price when age is not provided', async () => {
            const {body} = await request(app)
                .get('/prices?type=1jour')

            expect(body.cost).equal(35)
        });

        it('applies 35% Monday discount on regular Mondays', async () => {
            // 2019-02-11 is a Monday (not a holiday)
            const {body} = await request(app)
                .get('/prices?type=1jour&age=30&date=2019-02-11')

            // Base price 35, 35% discount = 22.75, ceiling = 23
            expect(body.cost).equal(23)
        });

        it('applies 35% Monday discount for seniors on regular Mondays', async () => {
            // 2019-02-11 is a Monday (not a holiday)
            const {body} = await request(app)
                .get('/prices?type=1jour&age=65&date=2019-02-11')

            // Base price 35, 75% senior = 26.25, 35% discount = 17.0625, ceiling = 18
            expect(body.cost).equal(18)
        });

        it('does NOT apply Monday discount on holiday Mondays', async () => {
            // 2019-02-18 is a Monday AND a holiday
            const {body} = await request(app)
                .get('/prices?type=1jour&age=30&date=2019-02-18')

            expect(body.cost).equal(35)
        });

        it('does NOT apply Monday discount on holiday Mondays for seniors', async () => {
            // 2019-02-18 is a Monday AND a holiday
            const {body} = await request(app)
                .get('/prices?type=1jour&age=65&date=2019-02-18')

            // Base price 35, 75% senior = 26.25, ceiling = 27
            expect(body.cost).equal(27)
        });

        it('does NOT apply Monday discount on non-Monday dates', async () => {
            // 2019-02-19 is a Tuesday
            const {body} = await request(app)
                .get('/prices?type=1jour&age=30&date=2019-02-19')

            expect(body.cost).equal(35)
        });

        it('returns full price when no date is provided', async () => {
            const {body} = await request(app)
                .get('/prices?type=1jour&age=30')

            expect(body.cost).equal(35)
        });
    });

    describe('Night pass pricing', () => {
        it('returns 0 for children under 6', async () => {
            const {body} = await request(app)
                .get('/prices?type=night&age=5')

            expect(body.cost).equal(0)
        });

        it('returns full price for age 6', async () => {
            const {body} = await request(app)
                .get('/prices?type=night&age=6')

            expect(body.cost).equal(19)
        });

        it('returns full price for adults aged 6-64', async () => {
            const {body} = await request(app)
                .get('/prices?type=night&age=30')

            expect(body.cost).equal(19)
        });

        it('returns full price for age 64', async () => {
            const {body} = await request(app)
                .get('/prices?type=night&age=64')

            expect(body.cost).equal(19)
        });

        it('returns 40% price for seniors over 64', async () => {
            const {body} = await request(app)
                .get('/prices?type=night&age=65')

            // Base price 19, 40% = 7.6, ceiling = 8
            expect(body.cost).equal(8)
        });

        it('does NOT apply Monday discount to night passes', async () => {
            // 2019-02-11 is a Monday
            const {body} = await request(app)
                .get('/prices?type=night&age=30&date=2019-02-11')

            expect(body.cost).equal(19)
        });
    });

    describe('PUT endpoint', () => {
        it('allows updating base prices', async () => {
            await request(app)
                .put('/prices?type=1jour&cost=50')

            const {body} = await request(app)
                .get('/prices?type=1jour&age=30')

            expect(body.cost).equal(50)
        });

        it('allows creating new pass types', async () => {
            await request(app)
                .put('/prices?type=week&cost=100')

            const {body} = await request(app)
                .get('/prices?type=week&age=30')

            expect(body.cost).equal(100)
        });
    });

    describe('Multi-pass pricing (ages parameter)', () => {
        it('returns prices for multiple ages as an array', async () => {
            const {body} = await request(app)
                .get('/prices?type=1jour&ages=5,15,25,64,65')

            expect(body.prices).to.be.an('array')
            expect(body.prices).to.have.lengthOf(5)
            expect(body.prices[0]).to.deep.equal({ age: 5, cost: 0 })
            expect(body.prices[1]).to.deep.equal({ age: 15, cost: 35 })
            expect(body.prices[2]).to.deep.equal({ age: 25, cost: 35 })
            expect(body.prices[3]).to.deep.equal({ age: 64, cost: 35 })
            expect(body.prices[4]).to.deep.equal({ age: 65, cost: 27 })
        });

        it('applies Monday discount to multiple ages correctly', async () => {
            // 2019-02-11 is a Monday (not a holiday)
            const {body} = await request(app)
                .get('/prices?type=1jour&ages=30,65&date=2019-02-11')

            expect(body.prices).to.deep.equal([
                { age: 30, cost: 23 },
                { age: 65, cost: 18 }
            ])
        });

        it('works with night passes', async () => {
            const {body} = await request(app)
                .get('/prices?type=night&ages=5,30,65')

            expect(body.prices).to.deep.equal([
                { age: 5, cost: 0 },
                { age: 30, cost: 19 },
                { age: 65, cost: 8 }
            ])
        });

        it('handles ages with spaces correctly', async () => {
            const {body} = await request(app)
                .get('/prices?type=1jour&ages=5, 15, 25')

            expect(body.prices).to.have.lengthOf(3)
            expect(body.prices[0]).to.deep.equal({ age: 5, cost: 0 })
        });
    });
});
