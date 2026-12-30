---
name: write-intent
description: Writes and changes an app.intent, the YAML file a codbex product (Atlas and the other editions built on Eclipse Dirigible) generates a whole business application from - entities, relations, checks, workflows, forms, reports, roles, seeds, e-mails, schedules, integrations. Use when the user describes a business application to build on codbex or Eclipse Dirigible, when a project has a *.intent file, or when a generated application needs another field, rule, status, approval, report or document.
---

# Write an intent

An `app.intent` at the root of a project says what an application is. The platform generates everything else from it: the model files, the database tables, the REST API, the pages and the processes. So the work is to describe the application in this one file, never to write the code it generates.

The references describe the intent language of the version in [references/VERSION](references/VERSION). A project on an older version may refuse a newer key. Its own validation (step 5) decides.

## How to work

1. **Read what is there.** Open the project's `*.intent`, and every project its `uses:` names. Keep the order, the comments and the formatting of what you do not change.
2. **Read [global-rules.md](references/global-rules.md) and [choosing-a-construct.md](references/choosing-a-construct.md) before you write anything.** The first holds the rules every block obeys. The second maps a sentence of a request to the construct that carries it, and lists the allowed values.
3. **List the requirements** of the request, one by one, in the user's words. For each, find its construct and read the reference that describes it. For a broad request ("a CRM"), propose a small set first and ask.
4. **Write the smallest file or change that carries them all.** Use only keys a reference documents. An unknown key is an error, and the keys are case-sensitive.
5. **Check it** against a running product, as described below, and correct what it reports.
6. **Report** each requirement and what carries it, and each one the language does not express, with what carries it instead.

## References

| File | Read it for |
| --- | --- |
| [global-rules.md](references/global-rules.md) | keys, relations and what a delete does, fixed values, defaults, recipients, links in messages. Always |
| [choosing-a-construct.md](references/choosing-a-construct.md) | from a request to a construct, the allowed values. Always |
| [entities-and-fields.md](references/entities-and-fields.md) | entities, field attributes, calculated fields, numbering, formats |
| [relations.md](references/relations.md) | pickers, dependent values, trees, other models (`uses`), many-to-many, registers valid on a date |
| [entity-pages.md](references/entity-pages.md) | lists, labels, banners, history, languages, personal and partner pages, calendar views, roles, seeds |
| [checks.md](references/checks.md) | rules across fields, lines and records, business keys |
| [locking-and-status.md](references/locking-and-status.md) | allowed status moves, read-only records, closed periods, void and close buttons, reversals |
| [processes.md](references/processes.md) | approvals, waits, timeouts, automatic steps |
| [forms-and-actions.md](references/forms-and-actions.md) | task forms, buttons with a dialog |
| [generates.md](references/generates.md) | an order to an invoice, partial quantities, creating on an event |
| [postings-and-totals.md](references/postings-and-totals.md) | accounting entries, totals kept on a parent, matching payments to invoices |
| [reports.md](references/reports.md) | aggregations, parameters, balances, statements, ageing, charts, dashboard tiles |
| [messages.md](references/messages.md) | e-mails, a document attached, a link for an outside reader |
| [schedules.md](references/schedules.md) | reminders, recurring documents, escalation |
| [integration.md](references/integration.md) | incoming and outgoing data, uploads, scans, exact export files, event conditions |
| [tools.md](references/tools.md) | what an AI assistant may read or propose. The skill `offer-assistant-tools` says how to choose |

A few parts of `reports.md`, `integration.md`, `postings-and-totals.md` and `locking-and-status.md` name a page of the published specification instead: financial statements, export files, settlements, reversals. Read that page when the request needs one.

When two references say different things, the one that describes the construct is right. The tables in `choosing-a-construct.md` are summaries.

## Easy to get wrong

- A report has no `label:`. Its title comes from its `name`.
- A `notExists` check cannot read its own entity, so "no two of these may overlap" is a Java class, not a check: a `calculatedActionOnCreate` that throws an `org.eclipse.dirigible.sdk.db.ValidationException` with the message. Do this only for a rule no check can carry.
- A field with `number:` needs its series declared in a file beside the intent, `<project>.numbers`. Write it too. Without it the application publishes, and then refuses its first document with an error 500:

  ```json
  {"series": [{"name": "Sales Invoice", "prefix": "SI", "size": 10}]}
  ```

  `name` is the `series:` of the intent, `size` the whole length with the prefix.
- `required: true` on a new field of an entity that already has records: the old ones stay empty, and each is refused at its next change until somebody fills it. Say so, or use a `requiredWhen` check that spares them.
- `timeout:` on a task leaves the task where it is. To hand it to somebody else after some days, let the timeout's step move the record to a status of its own (`Escalated`), and end the task on that move: `endOn: [{ onTransition: <Entity>, when: "Status == Escalated", next: <the other person's task> }]`. `endOn` is refused inside a `forEach`, so when every line has a task, start a process per line. When a date field already holds the deadline, `expire:` is shorter.
- Stock on hand, from movements with a positive quantity and a direction: a report with a `union:` of the entity with itself, one member with `amount: quantity` for what came in, one with `amount: "-quantity"` for what went out.
- A process that starts `onCreate` of a document starts before the document has lines. When the decision depends on the total, begin with a user task in which the author submits it.
- A total on the document's header is a roll-up over its lines ([postings-and-totals.md](references/postings-and-totals.md)). `aggregate: true` on the line's amount gives the footer alone.

## Check the file

A running product with the Web IDE validates an intent and tries its generation without writing anything:

```bash
curl -s -u admin:admin -H 'Content-Type: text/plain' --data-binary @app.intent \
  http://localhost:8080/services/ide/intent/validate | jq .issues
```

- An empty list: the file is valid. Otherwise each entry names the place and the reason. Correct exactly that and check again. The answer also repeats the whole model, which is why only `issues` is printed.
- An empty list does not prove every name. Read these again yourself, a mistake in them is not reported: a field in the `filter:` of a `union:` member, a value compared across a relation (`Contract.Status != 1`, by its seed id), the role of an `assignee:`, a series missing from the `.numbers` file.
- For a file with `uses:`, or to check against the project's own settings, add `?workspace=<workspace>&project=<project>&path=app.intent`. The other models must be in the same workspace.
- `admin` / `admin` is the default of a local trial. For any other address never ask for a password: give the user the command with their address and `-u <their user name>`, which asks them for it, and read what it answers.
- When nothing runs, offer to start a local one, and start it only when the user agrees:

```bash
docker run --rm -d --name codbex-atlas -p 127.0.0.1:8080:80 ghcr.io/codbex/codbex-atlas:latest
```

If the file could not be checked, say so. Do not call it valid.

A valid file is not yet an application. The user presses **Generate** in the Intent Editor and then **Publish**. Generate writes the model files and `gen/`, so never edit those by hand: change the intent and generate again.

## What the intent does not express

The intent says what the application means. How something is computed or exchanged is outside it, on purpose. Never invent a key for it, and never replace it in silence with something close: "the system finds the driver" is not "an officer picks the driver".

| The requirement | What carries it |
| --- | --- |
| A conversation with another system: certificates, acknowledgements, file transports | a Camel route in the project, feeding the entity's ordinary writes |
| An algorithm: a checksum, a match, a score | a Java class under `custom/`, named by a field's `calculatedActionOnCreate` / `calculatedActionOnUpdate` or by a service task's `delegate:` |
| The exact legal look of a printed document | the `.print` template, generated once and then edited by hand |
| A screen or a number of its own kind | an `actions:` page or a `widgets:` tile over an endpoint of the project |

Propose the intent's side of it, name the class or the file to write, and say plainly that it is written by hand: the application publishes without it, so nothing else will remind the user. Offer to write it.
