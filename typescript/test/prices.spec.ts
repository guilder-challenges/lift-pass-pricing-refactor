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

    describe('Day Pass (1jour)', () => {
        it('should return 0 for children under 6', async () => {
            const {body} = await request(app)
                .get('/prices?type=1jour&age=5')

            expect(body.cost).equal(0)
        });

        it('should return 25 for teens under 15 (70% of 35)', async () => {
            const {body} = await request(app)
                .get('/prices?type=1jour&age=14')

            expect(body.cost).equal(25)
        });

        it('should return 35 for adults (base price)', async () => {
            const {body} = await request(app)
                .get('/prices?type=1jour&age=30')

            expect(body.cost).equal(35)
        });

        it('should return 35 for adults when age not provided', async () => {
            const {body} = await request(app)
                .get('/prices?type=1jour')

            expect(body.cost).equal(35)
        });

        it('should return 27 for seniors over 64 (75% of 35)', async () => {
            const {body} = await request(app)
                .get('/prices?type=1jour&age=65')

            expect(body.cost).equal(27)
        });

        it('should apply 35% Monday discount for adults on non-holiday Monday', async () => {
            const {body} = await request(app)
                .get('/prices?type=1jour&age=30&date=2019-02-11')

            expect(body.cost).equal(23)
        });

        it('should apply 35% Monday discount for seniors on non-holiday Monday', async () => {
            const {body} = await request(app)
                .get('/prices?type=1jour&age=65&date=2019-02-11')

            expect(body.cost).equal(18)
        });

        it('should NOT apply Monday discount for children under 15', async () => {
            const {body} = await request(app)
                .get('/prices?type=1jour&age=14&date=2019-02-11')

            expect(body.cost).equal(25)
        });

        it('should NOT apply Monday discount on holidays', async () => {
            const {body} = await request(app)
                .get('/prices?type=1jour&age=30&date=2019-02-18')

            expect(body.cost).equal(35)
        });

        it('should apply Monday discount when no age provided', async () => {
            const {body} = await request(app)
                .get('/prices?type=1jour&date=2019-02-11')

            expect(body.cost).equal(23)
        });
    });

    describe('Night Pass', () => {
        it('should return 0 for children under 6', async () => {
            const {body} = await request(app)
                .get('/prices?type=night&age=5')

            expect(body.cost).equal(0)
        });

        it('should return 19 for anyone 6 and older under 65', async () => {
            const {body} = await request(app)
                .get('/prices?type=night&age=30')

            expect(body.cost).equal(19)
        });

        it('should return 19 for teens under 15', async () => {
            const {body} = await request(app)
                .get('/prices?type=night&age=14')

            expect(body.cost).equal(19)
        });

        it('should return 8 for seniors over 64 (40% of 19)', async () => {
            const {body} = await request(app)
                .get('/prices?type=night&age=65')

            expect(body.cost).equal(8)
        });

        it('should NOT apply Monday discount for night passes', async () => {
            const {body} = await request(app)
                .get('/prices?type=night&age=30&date=2019-02-11')

            expect(body.cost).equal(19)
        });
    });

    describe('PUT /prices endpoint', () => {
        it('should update existing pass type price', async () => {
            await request(app)
                .put('/prices?type=1jour&cost=40')
                .expect(200)

            const {body} = await request(app)
                .get('/prices?type=1jour&age=30')

            expect(body.cost).equal(40)
        });

        it('should insert new pass type price', async () => {
            await request(app)
                .put('/prices?type=newtype&cost=50')
                .expect(200)

            const {body} = await request(app)
                .get('/prices?type=newtype&age=30')

            expect(body.cost).equal(50)
        });
    });

    describe('Multi-pass pricing endpoint', () => {
        it('should return prices for multiple ages', async () => {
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

        it('should apply Monday discount to multiple ages for day pass', async () => {
            const {body} = await request(app)
                .get('/prices?type=1jour&ages=25,65&date=2019-02-11')

            expect(body.prices).to.be.an('array')
            expect(body.prices).to.have.lengthOf(2)
            expect(body.prices[0]).to.deep.equal({ age: 25, cost: 23 })
            expect(body.prices[1]).to.deep.equal({ age: 65, cost: 18 })
        });

        it('should work with night passes for multiple ages', async () => {
            const {body} = await request(app)
                .get('/prices?type=night&ages=5,30,65')

            expect(body.prices).to.be.an('array')
            expect(body.prices).to.have.lengthOf(3)
            expect(body.prices[0]).to.deep.equal({ age: 5, cost: 0 })
            expect(body.prices[1]).to.deep.equal({ age: 30, cost: 19 })
            expect(body.prices[2]).to.deep.equal({ age: 65, cost: 8 })
        });

        it('should handle single age in ages parameter', async () => {
            const {body} = await request(app)
                .get('/prices?type=1jour&ages=30')

            expect(body.prices).to.be.an('array')
            expect(body.prices).to.have.lengthOf(1)
            expect(body.prices[0]).to.deep.equal({ age: 30, cost: 35 })
        });
    });

});
