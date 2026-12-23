#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const { parseArgs } = require('node:util');
const Psr = require('../');

const HELP = `Usage: psr [OPTIONS] [FILE ...]

Generate text from PSR files. Reads stdin when there is no FILE or it is "-".

  -d, --debug  Dump the parsed rules
  -h, --help   This help message`;

function run() {
    const { values, positionals } = parseArgs({
        allowPositionals: true,
        options: {
            debug: { type: 'boolean', short: 'd' },
            help: { type: 'boolean', short: 'h' }
        }
    });

    if (values.help) {
        return HELP;
    }

    const psr = new Psr();

    for (const file of positionals.length ? positionals : ['-']) {
        psr.parse(fs.readFileSync(file === '-' ? 0 : file, 'utf8'));
    }

    return values.debug ? psr.toString() : psr.generate();
}

try {
    console.log(run());
} catch (err) {
    console.error(`psr: ${err.message}`);
    process.exitCode = 1;
}
