/*global beforeEach, describe, expect, it*/

var Psr;

Psr = require('./psr.js');

describe('Psr', function () {
    beforeEach(function () {
        spyOn(console, 'warn');
    });
    it('constructs with no arguments', function () {
        expect((new Psr()).toString()).toEqual('');
    });
    it('constructs with a string', function () {
        expect((new Psr('* a\nb')).toString()).toEqual('* a\n1:b');
    });
    describe('escaping', function () {
        [
            {
                escaped: "\\n",
                generate: "\n",
                name: "newline",
                input: "\\n",
            },
            {
                escaped: "\\r",
                generate: "\r",
                name: "carriage return",
                input: "\\r",
            },
            {
                escaped: "\\t",
                generate: "\t",
                name: "tab",
                input: "\\t",
            },
            {
                escaped: "v",
                generate: "v",
                name: "invalid",
                input: "\\v",
            },
            {
                escaped: "\\\\",
                generate: "\\",
                name: "backslash",
                input: "\\\\",
            },
            {
                // Need normal character at the end to prevent newline escaping
                escaped: "\\n\\r\\t\\\\ \\n\\r\\t\\\\x",
                generate: "\n\r\t\\ \n\r\t\\x",
                name: "mixed",
                input: "\\n\\r\\t\\\\\\ \\n\\r\\t\\\\\\x",
            }
        ].forEach(function (scenario) {
            describe(scenario.name, function () {
                var instance;

                beforeEach(function () {
                    instance = new Psr('* a\n' + scenario.input);
                });
                it('unescapes properly', function () {
                    expect(instance.generate()).toEqual(scenario.generate);
                });
                it('re-escapes properly', function () {
                    expect(instance.toString()).toEqual('* a\n1:' + scenario.escaped);
                });
            });
        });
    });
    describe('special sequences', function () {
        [
            {
                generate: '[',
                input: '[[]',
                name: 'left bracket'
            },
            {
                generate: ']',
                input: '[]]',
                name: 'right bracket'
            },
            {
                generate: '*',
                input: '[*]',
                name: 'asterisk'
            },
            {
                generate: '#',
                input: '[#]',
                name: 'pound'
            },
            {
                generate: ' ',
                input: '[ ]',
                name: 'space'
            }
        ].forEach(function (scenario) {
            describe(scenario.name, function () {
                var instance;

                beforeEach(function () {
                    instance = new Psr('*a\n' + scenario.input);
                });
                it('generates successfully', function () {
                    expect(instance.generate()).toEqual(scenario.generate);
                });
            });
        });
    });
    describe('generation', function () {
        it('replaces multiple things on one line', function () {
            expect((new Psr('*a\n[b] [b] [b]\n*b\nB!')).generate()).toEqual('B! B! B!');
        });
        it('works recursively', function () {
            expect((new Psr('*a\n[b]\n*b\n[c]\n*c\n[d]\n*d\nyes')).generate()).toEqual('yes');
        });
        it('capitalizes', function () {
            expect((new Psr('*a\n[^b]\n*b\nc')).generate()).toEqual('C');
        });
        it('throws with no rules', function () {
            expect(function () {
                (new Psr()).generate();
            }).toThrow();
        });
        it('replaces bad rules with empty strings', function () {
            expect((new Psr('*a\nb[c]d')).generate()).toEqual('bd');
        });
        it('uses the specified odds', function () {
            var result, tryCount;

            function run() {
                return (new Psr('*a\n[b][b][b][b][b][b][b][b][b]\n*b\nc\n10000:d')).generate();
            }

            result = run();

            for (tryCount = 0; result !== 'ddddddddd' && tryCount < 3; tryCount += 1) {
                result = run();
            }

            expect(result).toEqual('ddddddddd');
        });
    });
    describe('input processing', function () {
        it('converts newlines', function () {
            expect((new Psr('*a\na[b]\r*b\rb[c]\r\n*c\r\nc')).toString()).toEqual("* a\n1:a[b]\n* b\n1:b[c]\n* c\n1:c");
        });
        it('ignores comments', function () {
            expect((new Psr('*a\n# comment\na')).toString()).toEqual("* a\n1:a");
        });
        it('extends lines', function () {
            expect((new Psr('*1\\\n2\n3\\\\\n4\\\\\\\n5\n\\\\\\thing')).toString()).toEqual("* 12\n1:3\\\\\n1:4\\\\5\n1:\\\\\\thing");
        });
        it('sets the weights', function () {
            expect((new Psr('*a\nb\n0:c\n1:d\n2:e')).toString()).toEqual('* a\n1:b\n0:c\n1:d\n2:e');
        });
        it('removes whitespace', function () {
            expect((new Psr('* a\n \t   \t\t b  \t\t  \t')).toString()).toEqual('* a\n1:b');
        });
    });
    describe('regressions', function () {
        function repeat(psr, count) {
            var i, out = {};

            for (i = 0; i < count; i += 1) {
                out[psr.generate()] = true;
            }

            return Object.keys(out).sort();
        }

        afterEach(function () {
            Math.random = random;
        });

        var random = Math.random;

        it('keeps the rules when called without new', function () {
            expect(Psr('*a\nb').generate()).toEqual('b');
        });
        it('defaults the weight in addValue', function () {
            var psr = new Psr();

            psr.addValue('a', 'x');
            psr.addValue('a', 'y');
            expect(psr.toString()).toEqual('* a\n1:x\n1:y');
            expect(repeat(psr, 200)).toEqual(['x', 'y']);
        });
        it('treats unusable weights as 1', function () {
            var psr = new Psr();

            [-2, NaN, Infinity, 'x', null, ''].forEach(function (weight) {
                psr.addValue('a', 'b', weight);
            });
            expect(psr.rules.a.totalWeight).toEqual(6);
        });
        it('honors fractional weights', function () {
            var psr = new Psr();

            psr.addValue('a', 'x', 0.5);
            psr.addValue('a', 'y', 1.5);
            Math.random = function () { return 0.3; };
            expect(psr.generate()).toEqual('y');
            Math.random = function () { return 0.2; };
            expect(psr.generate()).toEqual('x');
        });
        it('selects by weight at the boundaries', function () {
            var psr = new Psr('*a\n3:x\n1:y');

            [[0, 'x'], [0.7499, 'x'], [0.75, 'y'], [0.9999, 'y']].forEach(function (pair) {
                Math.random = function () { return pair[0]; };
                expect(psr.generate()).toEqual(pair[1]);
            });
        });
        it('falls back to the last value on a rounding error', function () {
            Math.random = function () { return 1; };
            expect(new Psr('*a\nx\ny').generate()).toEqual('y');
        });
        it('never chooses a value with a weight of 0', function () {
            var psr = new Psr('*a\n0:x\ny\n0:z');

            psr.addValue('a', 'w', 0);
            [0, 0.5, 0.9999, 1].forEach(function (value) {
                Math.random = function () { return value; };
                expect(psr.generate()).toEqual('y');
            });
            expect(console.warn).not.toHaveBeenCalled();
        });
        it('expands to nothing with a warning when all weights are 0', function () {
            var psr = new Psr('*a\nb[c]d\n*c\n0:x\n0:y');

            expect(psr.generate()).toEqual('bd');
            expect(console.warn).toHaveBeenCalledOnceWith('psr: Rule "c" only has values with a weight of 0');
        });
        it('warns once about each missing rule', function () {
            var psr = new Psr('*a\nb[c][^d][c]');

            expect(psr.generate()).toEqual('b');
            expect(psr.generate()).toEqual('b');
            expect(console.warn.calls.allArgs()).toEqual([
                ['psr: Rule "c" is missing or has no values'],
                ['psr: Rule "d" is missing or has no values']
            ]);
        });
        it('does not warn about literals or []', function () {
            expect(new Psr('*a\n[[][]][*][#][ ][]x').generate()).toEqual('[]*# x');
            expect(console.warn).not.toHaveBeenCalled();
        });
        it('makes a right bracket when there are values before the first rule', function () {
            expect(new Psr('x\n*a\n[]]').generate('a')).toEqual(']');
        });
        it('allows rules named like object properties', function () {
            expect(new Psr('*constructor\n[__proto__][toString]\n*__proto__\nb').generate()).toEqual('b');
        });
        it('keeps text after an escaped newline in a weighted value', function () {
            expect(new Psr('*a\n2:b\\nc').generate()).toEqual('b\nc');
        });
        it('handles a continuation on the last line', function () {
            expect(new Psr('*a\nb\\').generate()).toEqual('b');
        });
        it('ignores a byte order mark', function () {
            expect(new Psr('\uFEFF*a\nb').generate()).toEqual('b');
        });
        it('explains endless recursion', function () {
            expect(function () {
                new Psr('*a\n[b]\n*b\n[a]').generate();
            }).toThrowError(/nested too deeply.*: a$/);
        });
        it('passes other errors through', function () {
            var psr = new Psr('*a\nb');

            psr.pickValue = function () { throw new TypeError('other'); };
            expect(function () { psr.generate(); }).toThrowError(TypeError, 'other');
        });
        it('does not create rules while generating', function () {
            var psr = new Psr();

            expect(psr.generate('x')).toEqual('');
            psr.parse('*a\n[missing]');
            psr.generate();
            expect(psr.toString()).toEqual('* a\n1:[missing]');
        });
        it('lists the starting rule first', function () {
            expect(new Psr('*b\nx\n*1\ny').toString()).toEqual('* b\n1:x\n* 1\n1:y');
        });
    });
});
