// Mistakes we never want to repeat. When something gets flagged in review,
// add a rule here so the same mistake fails `npm test` next time.
//
// Each rule scans every text file tracked by git. Add a `files` regex to
// narrow a rule to certain paths, or an `allow` regex for lines to let through.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const EM_DASH = String.fromCharCode(0x2014);
const EN_DASH = String.fromCharCode(0x2013);

const rules = [
  {
    name: 'No em dashes',
    why: 'Em dashes make copy read as AI-written. Use a period, comma, colon, or parentheses instead.',
    pattern: new RegExp(`${EM_DASH}|&mdash;|&#8212;|&#x2014;|\\\\u2014`, 'i'),
  },
  {
    name: 'No spaced en dashes standing in for em dashes',
    why: 'A spaced en dash is the same habit as an em dash. Ranges like "Run 3' + EN_DASH + 'inspired" without spaces are fine.',
    pattern: new RegExp(` ${EN_DASH} | &ndash; `),
  },
  {
    name: 'No AI-sounding buzzwords',
    why: 'These words make copy sound machine-written. Say the plain thing instead ("use" not "leverage", "fits" not "integrates seamlessly").',
    pattern: new RegExp(
      '\\b(' +
        [
          'delv(e|es|ed|ing)',
          'seamless(ly)?',
          'leverag(e|es|ed|ing)',
          'utiliz(e|es|ed|ing|ation)',
          'robust(ly|ness)?',
          'tapestry',
          'elevat(e|es|ing)',
          'empower(s|ed|ing|ment)?',
          'enhanc(e|es|ed|ing)',
          'unleash(es|ed|ing)?',
          'streamlin(e|es|ed|ing)',
          'cutting[- ]edge',
          'game[- ]chang(er|ers|ing)',
          'synerg(y|ies|istic)',
          'holistic(ally)?',
          'in today\'s',
          'testament to',
          'pivotal',
          'meticulous(ly)?',
          'ever[- ]evolving',
          'embark(s|ed|ing)?',
          'foster(s|ed|ing)?',
          'realm',
          'paramount',
          'transformative',
          'revolutioniz(e|es|ed|ing)',
          'supercharg(e|es|ed|ing)',
          'effortless(ly)?',
          'world[- ]class',
          'best[- ]in[- ]class',
          'comprehensive',
          'deep dives?',
          'dive into',
          'it\'s worth noting',
          'furthermore',
          'moreover',
          'harness(es|ed|ing)? the power',
          'navigat(e|es|ing) the complexit',
        ].join('|') +
        ')\\b',
      'i',
    ),
    // Quoted text we don't own, such as an official award citation.
    allow: /providing users enhanced capabilities/,
  },
  {
    name: 'Resume lists only shipped work',
    why: 'The resume shares what has shipped, not what is planned. Add a launch once it is out.',
    files: /^index\.html$/,
    pattern: /coming soon|coming in|upcoming/i,
  },
  {
    name: 'Fuseline text is at least 13px',
    why: 'Smaller labels were hard to read on phones. Use 13px or more.',
    files: /^games\/fuseline\.html$/,
    pattern: /(?:font-size:\s*|font:\s*\d+\s+)(?:\d|1[0-2])(?:\.\d+)?px/,
  },
  {
    name: 'Fuseline does not sell damage',
    why: 'Gold buys towers and rerolls. Damage comes from upgrades, not a paid boost.',
    files: /^games\/fuseline\.html$/,
    pattern: /powerUp|\+25% damage/,
  },
  {
    name: 'Fuseline upgrade row never scrolls sideways',
    why: 'Safari kept the scroll offset after unfolding, which cut off the left side of the panel.',
    files: /^games\/fuseline\.html$/,
    pattern: /overflow-x:\s*(auto|scroll)/,
  },
  {
    name: 'Fuseline bosses have no separate health bar',
    why: 'A boss wears its health bar over its head like every other enemy, in gold. No bar or name plate pinned to the board.',
    files: /^games\/fuseline\.html$/,
    pattern: /fillText\([^)]*Warden|boss-?(bar|health|hud)/i,
  },
  {
    name: 'Fuseline map keeps its orientation',
    why: 'Turning the board on wide screens made the map flip when the phone was unfolded.',
    files: /^games\/fuseline\.html$/,
    pattern: /wide \? ROWS|wide \? COLS|wide \? y : x/,
  },
  {
    name: 'Fuseline dialogs do not rely on "safe center"',
    why: 'Browsers without it pin the dialog to the top. Center with auto margins on ::before and ::after.',
    files: /^games\/fuseline\.html$/,
    pattern: /safe center/,
  },
];

const BINARY = /\.(png|jpe?g|gif|webp|ico|svg|woff2?|ttf|otf|mp3|wav|mp4|webm|pdf|zip)$/i;
// Vendored third-party files and this file (which lists the banned patterns).
const SKIP = /(^|\/)package-lock\.json$|^assets\/css\/tailwind\.css$|^tests\/lessons\.test\.mjs$/;

const files = execFileSync('git', ['ls-files'], { encoding: 'utf8' })
  .split('\n')
  .filter((f) => f && !BINARY.test(f) && !SKIP.test(f));

// Copy edits inside a quoted JS string (like an unescaped apostrophe) once
// broke about.html's whole script and emptied the project list.
test('Inline scripts in HTML pages parse', () => {
  const broken = [];
  for (const file of files.filter((f) => f.endsWith('.html'))) {
    const html = readFileSync(file, 'utf8');
    for (const [, attrs, code] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
      if (/\bsrc=/.test(attrs) || !code.trim()) continue;
      const type = (attrs.match(/type=["']([^"']+)/) || [])[1] || '';
      try {
        if (type === 'importmap') JSON.parse(code);
        else {
          const inputType = type === 'module' ? 'module' : 'commonjs';
          execFileSync(process.execPath, ['--check', `--input-type=${inputType}`], { input: code, stdio: 'pipe' });
        }
      } catch (e) {
        const detail = String(e.stderr || e.message).split('\n').find((l) => /Error/.test(l)) || 'parse error';
        broken.push(`  ${file}: ${detail.trim()}`);
      }
    }
  }
  assert.equal(broken.length, 0, `A script on these pages has a syntax error, so the page's JavaScript won't run:\n${broken.join('\n')}`);
});

for (const rule of rules) {
  test(rule.name, () => {
    const hits = [];
    for (const file of files) {
      if (rule.files && !rule.files.test(file)) continue;
      const lines = readFileSync(file, 'utf8').split('\n');
      lines.forEach((line, i) => {
        const match = line.match(rule.pattern);
        if (match && !rule.allow?.test(line)) hits.push(`  ${file}:${i + 1}: "${match[0]}" in: ${line.trim().slice(0, 120)}`);
      });
    }
    assert.equal(hits.length, 0, `${rule.why}\n${hits.join('\n')}`);
  });
}

// Owner's rule: every Fuseline upgrade needs at least 2 fusions, or it can end up a dead pick.
// The folded Duo shows Safari's buttons over the right 84px, and a page-widening add-on rewrites whatever
// reaches under them. It once squeezed the upgrade cards to nothing.
test('Fuseline keeps clear of the button strip on the folded Duo', () => {
  const html = readFileSync('games/fuseline.html', 'utf8');
  const block = html.match(/@media \(min-width: 455px\) and \(max-width: 480px\) and \(orientation: portrait\) \{([\s\S]*?)\n        \}/)?.[1] ?? '';
  for (const part of [/\.overlay \{[^}]*padding-right: 84px/, /\.tall \.detail \{ right: 82px/, /\.tall \.acts::after \{[^}]*75px/]) assert.match(block, part);
  assert.match(html, /\.cards, \.modes \{ min-width:/, 'cards need a min-width so nothing can collapse them');
});

// Hidden weighting once made some upgrades 17 times likelier than others. Upgrade picks stay evenly random.
test('Fuseline upgrade options are evenly random', () => {
  const html = readFileSync('games/fuseline.html', 'utf8');
  const roll = html.match(/function rollCards\([\s\S]*?\n        \}/)[0];
  assert.match(roll, /bag\[Math\.floor\(Math\.random\(\) \* bag\.length\)\]/);
  assert.doesNotMatch(roll, /weighted\((pool|bag)|lean/);
});

test('Every Fuseline upgrade has at least 2 fusions', () => {
  const html = readFileSync('games/fuseline.html', 'utf8');
  const block = (name, end) => html.split(`const ${name} = `)[1].split(end)[0];
  const mods = [...block('MODS', '\n        };').matchAll(/^ +(\w+): *\{ name: (.*)$/gm)].map((m) => ({ id: m[1], passive: /passive: 1/.test(m[2]) }));
  const pairs = [...block('FUSIONS', '\n        ];').matchAll(/ a: '(\w+)', +b: '(\w+)'/g)].map((m) => [m[1], m[2]]);
  assert.ok(mods.length > 20 && pairs.length > 20, 'Could not read the upgrade or fusion list');
  const few = mods.filter((m) => pairs.filter((p) => p.includes(m.id)).length < 2).map((m) => m.id);
  assert.deepEqual(few, [], 'These upgrades have fewer than 2 fusions');
  const passive = new Set(mods.filter((m) => m.passive).map((m) => m.id));
  assert.deepEqual(pairs.filter((p) => p.every((id) => passive.has(id))), [], 'Two passives cannot fuse: the result would take a slot without freeing one');
});

// Owner's rules: a fusion unlocks something new with its own look, upgrades stop at level 10,
// cursed relics show a real prize next to their price, and nothing is bolted on outside the upgrades.
test('Fuseline fusions, level cap, curses and Overdrive follow the rules', () => {
  const html = readFileSync('games/fuseline.html', 'utf8');
  const block = (name, end) => html.split(`const ${name} = `)[1].split(end)[0];
  const names = [...block('FUSIONS', '\n        ];').matchAll(/\{ name: '([^']+)'/g)].map((m) => m[1]);
  const forms = new Map([...block('FORMS', '\n        };').matchAll(/'([^']+)': \['(\w+)', '([^']+)'\]/g)].map((m) => [m[1], m[3]]));
  assert.deepEqual(names.filter((n) => !forms.has(n)), [], 'Every fusion needs its own icon in FORMS');
  assert.equal(new Set(forms.values()).size, forms.size, 'Two fusions share an icon');
  assert.match(html, /const TOP = 10,/);
  for (const line of block('RELICS', '\n        };').split('\n').filter((l) => /cursed: 1/.test(l))) assert.match(line, /up: '.+', down: '.+'/);
  assert.match(html, /out\.length === seat && dark\.length/, 'a boss draft must include a cursed relic');
  assert.doesNotMatch(html.match(/function boom\([\s\S]*?\n        \}/)[0], /charge/, 'Overdrive only comes from its upgrade');
});

// Towers around the entrance once killed nearly everything as it appeared, which left the long
// Easy and Normal paths unused. Enemies are out of reach until they pass the gate.
test('Fuseline enemies cannot be trapped at the entrance', () => {
  const html = readFileSync('games/fuseline.html', 'utf8');
  const share = (k) => Number(html.match(new RegExp(`const ENTRANCE = \\{[^}]*${k}: ([\\d.]+)`))[1]);
  assert.ok(share('easy') >= 0.2 && share('normal') >= 0.2 && share('hard') > 0, 'Easy and Normal need a long protected entrance');
  assert.match(html.match(/function spawn\([\s\S]*?\n        \}/)[0], /g\.coming\.push\(e\)/, 'new enemies start in g.coming');
  assert.equal(html.match(/g\.foes\.push\(/g).length, 1, 'enemies only join g.foes at the gate');
  assert.match(html, /e\.d >= g\.map\.gate\) g\.foes\.push\(e\)/);
  assert.doesNotMatch(html, /\.d = Math\.max\(0, \w\.d - /, 'knockbacks stop at the gate');
});
