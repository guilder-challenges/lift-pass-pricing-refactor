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

    it('does something', async () => {

        const {body} = await request(app)
            .get('/prices?type=1jour')

        expect(body.putSomethingHere).equal(35)
    });

});
