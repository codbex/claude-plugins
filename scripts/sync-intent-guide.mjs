#!/usr/bin/env node
/*
 * Copyright (c) 2026 codbex or an codbex affiliate company and contributors
 *
 * All rights reserved. This program and the accompanying materials are made available under the
 * terms of the Eclipse Public License v2.0 which accompanies this distribution, and is available at
 * http://www.eclipse.org/legal/epl-v20.html
 *
 * SPDX-FileCopyrightText: 2026 codbex or an codbex affiliate company and contributors
 * SPDX-License-Identifier: EPL-2.0
 */

// Writes the references of the write-intent skill from the guide the Intent Editor's own assistant
// uses, taken from the Eclipse Dirigible release the codbex products of the same version carry.
//
//   node scripts/sync-intent-guide.mjs 15.66.0            write the references of that release
//   node scripts/sync-intent-guide.mjs --check            fail when a reference is not what the recorded release gives
//   node scripts/sync-intent-guide.mjs 15.66.0 <file>     read the guide from a local file instead of GitHub
//
// Every part of the guide goes to exactly one file. A part the map below does not name stops the
// script, so a construct added by a release is never left out in silence.

import { mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const PLUGIN = join(dirname(fileURLToPath(import.meta.url)), '..', 'plugins', 'codbex-developer');
const REFERENCES = join(PLUGIN, 'skills', 'write-intent', 'references');
const VERSION_FILE = join(REFERENCES, 'VERSION');
const GUIDE = 'components/engine/engine-intent/src/main/resources/intent-assistant-guide.md';
// the Read tool answers about 25 000 tokens at once, so a larger file would be read in pieces
const MAX_BYTES = 90_000;
// The Claude directory takes no more text than this in a plugin. Images are not counted.
const MAX_PLUGIN_BYTES = 500 * 1024;
const IMAGES = ['.png', '.jpg', '.jpeg', '.gif', '.webp'];
// the Read tool cuts a line longer than 2000 characters
const MAX_LINE = 1000;

// Parts written for the editor's own assistant and its tools. SKILL.md says what applies here.
const SKIPPED = [
    '# Intent Assistant Guide', '## How you work', '## Proposing a change', '## The coverage audit', '## What is deliberately not intent',
    '## Capabilities',
];

// Parts few applications need, which the published specification describes in full. The reference names
// the page instead of repeating it, to stay within MAX_PLUGIN_BYTES.
const PUBLISHED = {
    '#### reports[].kind: balance': 'https://www.intentfile.org/spec/reports',
    '#### reports[].kind: statement': 'https://www.intentfile.org/spec/reports',
    '#### reports[].kind: ledger': 'https://www.intentfile.org/spec/reports',
    '### exports': 'https://www.intentfile.org/spec/integration',
    '### settlements': 'https://www.intentfile.org/spec/totals',
    '### reversals': 'https://www.intentfile.org/spec/transitions-and-postings',
};

// file -> [title, the starts of the parts it holds]. A part is a heading of the guide, or, inside the
// section on entities, a bold paragraph or a bullet of the field attributes.
const FILES = {
    'global-rules.md': ['Rules that hold everywhere', ['## Global rules']],
    'choosing-a-construct.md': ['From a request to a construct, and the allowed values', [
        '## Mapping requests to capabilities', '## Allowed values',
    ]],
    'entities-and-fields.md': ['Entities and their fields', [
        '### entities', '**Use when:**', '**Rules:**', '**Field attributes', '- `defaultValue:', '- `unique: true`', '- `label: <text>` - the field', '- `countryLabels:',
        '- `labels:', '- `major:', '- `aggregate: true`', '- `readOnly: true`', '- `function: DocumentTitle`', '- `precision`',
        '- `follows` (on a `date`', '- `roundTo`', '- `size`', '- `format`', '- `pattern`', '- `patternMessage`', '- `normalize`',
        '- `visibleWhen:', '- `placement:', '- `emptyText:', '- `calculatedOnCreate`', '- `calculatedActionOnCreate`',
        '**First-class document numbering', '**When the record entered a status', '**A flag at most one row holds',
        '**Renaming or removing a field', '**Custom imports', '### date functions in calculated fields',
    ]],
    'relations.md': ['Relations and other models', [
        '- `follows` (on a `manyToOne`', '- `show`', '- `dependsOn`', '- `where`', '- `label: <text>` / `countryLabels:', '- `pickable:',
        '- `inlineCreate:', '- `hierarchy:', '- `tree:', '- `leafOnly:', '### Cross-model references', '### related', '### Many-to-many',
        '### Subset', '### resolves', '### expansions',
    ]],
    'entity-pages.md': ['Lists, record pages, languages and who sees what', [
        '- `systemProperties:', '**Audit columns:', '**Change history', '**Duplicate action', '**Copy a picked document', '**Control order',
        '**List columns', '**Default row order', '**Display labels', '**The line under the record page', '**Banners on the record page',
        '**Personal surfaces', '**One record per member', '**Partner surfaces', '**A "Mine" filter', '**Multilingual entities',
        '**A key is not a label', '**Shared-shell grouping', '### function', '### views', '### permissions', '### seeds',
    ]],
    'checks.md': ['Checks and business keys', ['- `unique:` (entity-level)', '- `checks:']],
    'locking-and-status.md': ['Status, locking and transitions', [
        '- `immutableWhen:', '- `refresh:', '- `immutable: true`', '- `systemWritten:', '- `period:', '- `immutableInPeriod:',
        '- `lifecycle:', '- `locksWithMaster:', '### transitions', '### reversals', '### phases',
    ]],
    'processes.md': ['Processes and approvals', ['### processes']],
    'forms-and-actions.md': ['Forms and action buttons', ['### forms', '### actions']],
    'generates.md': ['Creating one document from another', ['### generates']],
    'postings-and-totals.md': ['Postings, roll-ups and settlements', ['- `postings:', '### rollups', '### settlements']],
    'reports.md': ['Reports and dashboard tiles', [
        '- `ageing(', '- `orderBy:` (on a report)', '- relative moments', '- `aging:', '- `union:', '- `having:', '- `notExists:',
        '### reports', '#### reports[].parameters', '#### reports[].scope', '#### reports[].kind: balance', '#### reports[].kind: statement',
        '#### reports[].kind: ledger', '#### reports[].chart', '#### reports[].widget', '#### The status badge', '#### Statuses may be named', '### widgets',
    ]],
    'messages.md': ['E-mail, documents by mail and share links', [
        '### notifications', '### a styled message', '### a sentence that depends', '### one look for every mail',
        '### send a document by e-mail', '### record what a delivery did', '### mail a REPORT', '### naming a rendered document', '### share',
    ]],
    'schedules.md': ['Schedules', ['### schedules']],
    'integration.md': ['Other systems, files and events', [
        '### webhooks', '### integrations', '### the event axis', '#### `when:`', '### which writes are observable', '### inbound',
        '#### accept + map', '#### dedupe', '#### collections', '### imports', '### captures', '### outbound', '### exports',
    ]],
    'tools.md': ['Tools for AI assistants', ['### tools']],
};

function split(guide) {
    const parts = [];
    let fenced = false;
    let inEntities = false;
    let inAttributes = false;
    for (const line of guide.split('\n')) {
        const heading = !fenced && /^#{1,4} /.test(line);
        if (heading) {
            inEntities = line.startsWith('### entities');
            inAttributes = false;
        }
        // "**reference to a series** - ..." opens a wrapped line, not a paragraph of its own
        const paragraph = !fenced && inEntities && /^\*\*/.test(line) && parts.at(-1).at(-1).trim() === '';
        if (paragraph) {
            inAttributes = line.startsWith('**Field attributes');
        }
        const attribute = !fenced && inAttributes && line.startsWith('- ');
        if (heading || paragraph || attribute || parts.length === 0) {
            parts.push([]);
        }
        parts.at(-1).push(line);
        if (/^\s*```/.test(line)) {
            fenced = !fenced;
        }
    }
    return parts;
}

/** The numbers of platform issues tell an application's developer nothing. */
function withoutIssueNumbers(text) {
    return text.replace(/ ?\((#\d{3,5}(, | \/ )?)+\)/g, '');
}

/** One space where a YAML example aligns its columns with several. The indentation and the texts in quotes stay. */
function withoutAlignment(line) {
    const indent = /^ */.exec(line)[0];
    return indent + line.slice(indent.length).replace(/"(?:[^"\\]|\\.)*"|'[^']*'| {2,}/g, (match) => (match.startsWith(' ') ? ' ' : match));
}

/** The same text in fewer bytes: the lines of a paragraph joined, and the YAML examples without their alignment. */
function compact(text) {
    const lines = [];
    let fence = null;
    let paragraph = false;
    for (const line of text.split('\n')) {
        const marker = /^\s*```(\w*)/.exec(line);
        const startsBlock = /^\s*($|[-*+] |\d+[.)] |[|#<>])/.test(line);
        if (marker || fence !== null) {
            lines.push(fence === 'yaml' && !marker ? withoutAlignment(line) : line);
        } else if (paragraph && !startsBlock && lines.at(-1).length + line.trim().length < MAX_LINE) {
            lines[lines.length - 1] += ` ${line.trim()}`;
        } else {
            lines.push(line);
        }
        if (marker) {
            fence = fence === null ? marker[1] : null;
        }
        paragraph = !marker && fence === null && !/^\s*($|[|#<])/.test(line);
    }
    return lines.join('\n');
}

function published(heading, url) {
    return `${heading}\n\nNot repeated here. The specification describes it: ${url}. Read that page before you write one. `
        + 'If you cannot, say so and leave this part out. Never guess its keys.';
}

/** What the directory counts: every file of the plugin that is not an image. */
function pluginBytes(folder = PLUGIN) {
    return readdirSync(folder, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile() && !IMAGES.includes(extname(entry.name)))
        .reduce((sum, entry) => sum + statSync(join(entry.parentPath, entry.name)).size, 0);
}

function checkPluginSize() {
    const bytes = pluginBytes();
    if (bytes > MAX_PLUGIN_BYTES) {
        throw new Error(`The plugin holds ${bytes} bytes of text, the directory takes ${MAX_PLUGIN_BYTES}: name another part in PUBLISHED`);
    }
    console.log(`The plugin holds ${bytes} of the ${MAX_PLUGIN_BYTES} bytes of text the directory takes.`);
}

function render(guide, version) {
    const parts = split(guide);
    const taken = new Set();
    const files = {};
    const matching = (start) => parts.filter((part) => part[0].startsWith(start));
    for (const start of SKIPPED) {
        matching(start).forEach((part) => taken.add(part));
    }
    for (const [file, [title, starts]] of Object.entries(FILES)) {
        const body = [];
        for (const start of starts) {
            const found = matching(start);
            if (found.length === 0) {
                throw new Error(`${file}: the guide of ${version} has no part starting with "${start}"`);
            }
            for (const part of found) {
                if (taken.has(part)) {
                    throw new Error(`${file}: "${part[0]}" is taken twice`);
                }
                taken.add(part);
                body.push(PUBLISHED[start] ? published(part[0], PUBLISHED[start]) : part.join('\n').trimEnd());
            }
        }
        const text = `<!-- Generated by scripts/sync-intent-guide.mjs from the intent guide of Eclipse Dirigible ${version}. Do not edit. -->\n\n`
            + `# ${title}\n\n${compact(withoutIssueNumbers(body.join('\n\n')))}\n`;
        if (Buffer.byteLength(text) > MAX_BYTES) {
            throw new Error(`${file}: ${Buffer.byteLength(text)} bytes, more than ${MAX_BYTES} - divide it in the map`);
        }
        files[file] = text;
    }
    const left = parts.filter((part) => !taken.has(part));
    if (left.length > 0) {
        throw new Error(`The map names no file for:\n${left.map((part) => `  ${part[0].slice(0, 120)}`).join('\n')}`);
    }
    files.VERSION = `${version}\n`;
    return files;
}

async function readGuide(version, file) {
    if (file) {
        return readFileSync(file, 'utf8');
    }
    const url = `https://raw.githubusercontent.com/eclipse-dirigible/dirigible/v${version}/${GUIDE}`;
    const response = await fetch(url);
    if (!response.ok) {
        throw new Error(`${url} answered ${response.status}`);
    }
    return response.text();
}

const [first, file] = process.argv.slice(2);
const check = first === '--check';
const version = check ? readFileSync(VERSION_FILE, 'utf8').trim() : first;
if (!/^\d+\.\d+\.\d+$/.test(version ?? '')) {
    console.error('Usage: sync-intent-guide.mjs <version> [guide file] | --check [guide file]');
    process.exit(2);
}
try {
    const files = render(await readGuide(version, file), version);
    if (check) {
        const onDisk = readdirSync(REFERENCES);
        const wrong = [...new Set([...onDisk, ...Object.keys(files)])].filter(
            (name) => !onDisk.includes(name) || files[name] !== readFileSync(join(REFERENCES, name), 'utf8'));
        if (wrong.length > 0) {
            throw new Error(`Not what the guide of ${version} gives: ${wrong.join(', ')}. Run: node scripts/sync-intent-guide.mjs ${version}`);
        }
        console.log(`The references are the guide of ${version}.`);
    } else {
        rmSync(REFERENCES, { recursive: true, force: true });
        mkdirSync(REFERENCES, { recursive: true });
        for (const [name, text] of Object.entries(files)) {
            writeFileSync(join(REFERENCES, name), text);
            console.log(`${String(Buffer.byteLength(text)).padStart(6)}  ${name}`);
        }
    }
    checkPluginSize();
} catch (error) {
    console.error(error.message);
    process.exit(1);
}
