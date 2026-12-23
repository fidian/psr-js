# psr

Generate random words, names, sentences and other text from a set of weighted rules (a *phrase structure rule* grammar). It has produced letters to Santa, GUIDs, realistic names, addresses, phone numbers, Elvish words, D&D magic items and passphrases.

## Command line

```bash
npm install -g psr
psr my-rules.psr
```

With no file, or with `-`, the rules come from stdin. Several files are combined. `psr --debug FILE` shows the parsed rules. The [examples](examples) make dice rolls, passphrases, GUIDs, addresses and phone numbers.

## JavaScript

```javascript
const Psr = require('psr');

const psr = new Psr(`
* MAIN
[^NAME] is going to the [PLACE].

* NAME
timothy
jack

* PLACE
3:library
shed
`);

psr.addValue('PLACE', 'store');    // weight 1
psr.addValue('PLACE', 'park', 2);  // twice as likely as "store"

console.log(psr.generate());        // Jack is going to the library.
console.log(psr.generate('PLACE')); // park
```

* `new Psr([text])` creates a generator, optionally with rules.
* `parse(text)` adds more rules and values.
* `addValue(rule, value, [weight])` adds one value.
* `generate([rule])` returns text, beginning with the first rule unless you name another. It throws when there are no rules or when a rule always leads back to itself.
* `toString()` returns the parsed rules.

## Rule files

| Syntax | Meaning |
| --- | --- |
| `# text` | A comment. |
| `* NAME` | Starts a rule. Names are case sensitive. The first rule is where generation begins. |
| `text` | A possible value for the current rule. |
| `10:text` | A value with a weight, making it 10 times as likely as a value without one. Write `1:10:30` for a value that itself starts with a number and a colon. |
| `[NAME]` | Replaced with a random value from that rule. A rule that doesn't exist becomes nothing. |
| `[^NAME]` | The same, with the first letter capitalized. |
| `[[]` `[]]` `[*]` `[#]` `[ ]` | A literal `[`, `]`, `*`, `#` or space. |
| `\n` `\r` `\t` `\\` | Newline, carriage return, tab, backslash. |
| `\` at the end of a line | Continues on the next line. |

Blank lines are ignored, as are spaces at either end of a value.

Rules may refer to themselves as long as there is a way out:

```
* LAUGH
2:ha[LAUGH]
ha
```

Values are chosen with `Math.random()`, so do not use the results as passwords or as GUIDs that must be hard to guess.

## License

MIT with two extra clauses about advertising and acknowledgment. See [LICENSE.md](LICENSE.md).
