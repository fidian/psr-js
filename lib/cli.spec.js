'use strict';

const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');

function psr(args, input) {
    return spawnSync(process.execPath, [path.join(root, 'bin/psr.js'), ...args], {
        cwd: root,
        encoding: 'utf8',
        input: input || ''
    });
}

describe('psr command', () => {
    const formats = {
        'dice.psr': /^1d4: [1-4]\n1d6: [1-6]\n1d8: [1-8]\n1d10: (\d|10)\n1d12: (\d|1[0-2])\n1d20: (1?\d|20)\n$/,
        'diceware.psr': /^\S+( \S+){4}\n$/,
        'guid.psr': /^[\dA-F]{8}-[\dA-F]{4}-4[\dA-F]{3}-[89AB][\dA-F]{3}-[\dA-F]{12}\n$/,
        'name-and-address.psr': /^\S+ \S+\n\d{3,4} .+\n.+, [A-Z]{2}\n$/,
        'nanp-phone-number.psr': /^\([2-9][0-8]\d\) [2-9]\d\d-\d{4}\n$/
    };

    for (const file of fs.readdirSync(path.join(root, 'examples'))) {
        it(`runs ${file}`, () => {
            const result = psr([`examples/${file}`]);

            expect(result.stdout).toMatch(formats[file]);
            expect(result.stderr).toBe('');
        });
    }

    it('reads stdin by default and with -', () => {
        expect(psr([], '*a\nb').stdout).toBe('b\n');
        expect(psr(['-'], '*a\nb').stdout).toBe('b\n');
    });

    it('warns about a missing rule on stderr only', () => {
        const result = psr([], '*a\nb[c]');

        expect(result.status).toBe(0);
        expect(result.stdout).toBe('b\n');
        expect(result.stderr).toBe('psr: Rule "c" is missing or has no values\n');
    });

    it('dumps rules and shows help', () => {
        expect(psr(['-d'], '*a\nb').stdout).toBe('* a\n1:b\n');
        expect(psr(['-h']).stdout).toContain('Usage: psr');
    });

    for (const [name, args] of [['a missing file', ['nope.psr']], ['no rules', []], ['a bad option', ['--nope']]]) {
        it(`fails cleanly with ${name}`, () => {
            const result = psr(args);

            expect(result.status).toBe(1);
            expect(result.stdout).toBe('');
            expect(result.stderr).toMatch(/^psr: .+\n$/);
        });
    }
});
