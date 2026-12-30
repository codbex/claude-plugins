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

// Generates and publishes every <folder>/<example>/ with an app.intent on a running product of its own, as it is,
// and calls what was generated. See examples/README.md.
//
//   node scripts/check-examples.mjs <folder> [http://localhost:8271]
//
// The sign-in is the default of a local product. USERNAME and PASSWORD in the environment name another.

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const [folder, base = 'http://localhost:8271'] = process.argv.slice(2);
if (!folder) {
    console.error('Usage: check-examples.mjs <folder> [base address]');
    process.exit(2);
}
const { USERNAME = 'admin', PASSWORD = 'admin' } = process.env;
const authorization = `Basic ${Buffer.from(`${USERNAME}:${PASSWORD}`).toString('base64')}`;
const WORKSPACES = '/services/ide/workspaces/workspace';
const DEADLINE_MILLIS = 120_000;

function call(path, method = 'GET', body = undefined, type = 'text/plain') {
    return fetch(base + path, { method, body, headers: { authorization, ...(body === undefined ? {} : { 'Content-Type': type }) } });
}

async function send(path, method, body, type) {
    const response = await call(path, method, body, type);
    if (!response.ok) {
        throw new Error(`${method} ${path} answered ${response.status}: ${(await response.text()).slice(0, 300)}`);
    }
    return response;
}

/** The paths of all files below a folder of the workspace, relative to the project. */
function files(node, path = '') {
    return [...(node.files ?? []).map((file) => path + file.name),
        ...(node.folders ?? []).flatMap((child) => files(child, `${path}${child.name}/`))];
}

/** A series nobody declares is not reported by the product until the first document is refused. */
function checkNumbers(name) {
    const intent = readFileSync(join(folder, name, 'app.intent'), 'utf8');
    const used = [...intent.matchAll(/\bnumber:\s*\{?[^}]*?\bseries:\s*([^,}\n]+)/g)].map((match) => match[1].trim().replace(/^["']|["']$/g, ''));
    const declared = readdirSync(join(folder, name)).filter((file) => file.endsWith('.numbers'))
        .flatMap((file) => JSON.parse(readFileSync(join(folder, name, file), 'utf8')).series.map((series) => series.name));
    const missing = used.filter((series) => !declared.includes(series));
    if (missing.length) {
        throw new Error(`no .numbers file declares the series: ${missing.join(', ')}`);
    }
}

async function generateAndPublish(name) {
    checkNumbers(name);
    await send(`${WORKSPACES}/${name}`, 'POST');
    // whatever Claude wrote beside the intent goes with it: a number series, a class under custom/
    for (const entry of readdirSync(join(folder, name), { recursive: true, withFileTypes: true }).filter((found) => found.isFile())) {
        const path = join(entry.parentPath, entry.name);
        await send(`${WORKSPACES}/${name}/${relative(join(folder, name), path).split(sep).join('/')}`, 'POST', readFileSync(path, 'utf8'));
    }
    const result = await (await send(`/services/ide/intent/generate?workspace=workspace&project=${name}&path=app.intent`, 'POST')).json();
    const failed = (result.codeGenerations ?? []).filter((generation) => !generation.generated);
    if (result.issues?.length || failed.length || !result.codeGenerations?.length) {
        throw new Error(`not generated: ${JSON.stringify({ issues: result.issues, failed })}`);
    }
    await send(`/services/ide/publisher/workspace/${name}`, 'POST');
    const project = await (await send(`${WORKSPACES}/${name}`, 'GET')).json();
    // a personal page's controller answers a person who has a record of their own, and the administrator has none
    return files(project).filter((path) => /^gen\/.*\/api\/.*Controller\.java$/.test(path) && !/(My|Partner)Controller\.java$/.test(path))
        .map((path) => `/services/java/${name}/${path.replace(/\.java$/, '')}`);
}

/** Waits until the platform has compiled the application, then calls every list and report of it. */
async function answers(controllers) {
    const deadline = Date.now() + DEADLINE_MILLIS;
    let left = controllers;
    for (;;) {
        const statuses = await Promise.all(left.map(async (path) => [path, (await call(path)).status]));
        const wrong = statuses.filter(([, status]) => status !== 200);
        if (wrong.length === 0) {
            return;
        }
        if (Date.now() > deadline) {
            throw new Error(`published, but these do not answer:\n${wrong.map(([path, status]) => `    ${status} ${path}`).join('\n')}`);
        }
        left = wrong.map(([path]) => path);
        await new Promise((resolve) => setTimeout(resolve, 2000));
    }
}

const names = readdirSync(folder).filter((name) => existsSync(join(folder, name, 'app.intent')));
if (names.length === 0) {
    console.error(`${folder} holds no <example>/app.intent`);
    process.exit(2);
}
const workspace = await call(WORKSPACES, 'POST');
if (workspace.status >= 400 && workspace.status !== 409) {
    console.error(`${base} answered ${workspace.status} to a new workspace`);
    process.exit(1);
}
let failures = 0;
for (const name of names) {
    try {
        const controllers = await generateAndPublish(name);
        await answers(controllers);
        console.log(`PASS  ${name}: generated, published, ${controllers.length} lists and reports answer`);
    } catch (error) {
        failures += 1;
        console.log(`FAIL  ${name}: ${error.message}`);
    }
}
process.exit(failures === 0 ? 0 : 1);
