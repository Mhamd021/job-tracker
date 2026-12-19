import { computeScore } from "../src/analysis/score";


describe('test scoring system',()=>

    {
        it('should return 100 for all requirements present',()=>
            {
                const score = computeScore([{importance:'must',status:'present'},{importance:'must',status:'present'},{importance:'must',status:'present'}]);
                expect(score).toBe(100);
            });

        it('should return 0 if no requirements are present',()=>
            {
                const score = computeScore([{importance:'must',status:'missing'},{importance:'must',status:'missing'},{importance:'must',status:'missing'}]);
                expect(score).toBe(0);
            });

            it('should compute score correctly',()=>
            {
                const score = computeScore([{importance:'must',status:'present'},{importance:'nice',status:'missing'},{importance:'must',status:'present'}]);
                expect(score).toBe(86);
            });

            it('a nice-only missing requirement scores higher than a must-only missing requirement with equal array sizes',()=>
            {
                const niceOnlyMissing = computeScore([
                    {importance:'nice',status:'missing'},
                    {importance:'must',status:'present'},
                    {importance:'must',status:'present'},
                ]);
                const mustOnlyMissing = computeScore([
                    {importance:'must',status:'missing'},
                    {importance:'must',status:'present'},
                    {importance:'must',status:'present'},
                ]);

                expect(niceOnlyMissing).toBeGreaterThan(mustOnlyMissing);
            });

            it('an empty requirement list scores 0 and never NaN',()=>
            {
                const score = computeScore([]);
                expect(score).toBe(0);
                expect(score).not.toBeNaN();
            });

            it('the result is always a whole number',()=>
            {
                const score = computeScore([
                    {importance:'must',status:'present'},
                    {importance:'nice',status:'missing'},
                    {importance:'must',status:'present'},
                ]);
                expect(Number.isInteger(score)).toBe(true);
            });
           
            it('should round to the nearest whole number',()=>{
                const score = computeScore([
                    {importance:'must',status:'present'},
                    {importance:'must',status:'missing'},                    
                {importance:'nice',status:'present'},
                {importance:'nice',status:'present'},
                ]);
                expect(score).toBe(63);
            });
    });