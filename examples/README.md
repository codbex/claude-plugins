# Examples

The set the `codbex-developer` plugin is judged by. Each `request.md` is what a user writes, and under it what the result has to do. Claude gets the request and the plugin, nothing else, and writes an `app.intent`.

| Example | What it exercises |
| --- | --- |
| [equipment-rental](equipment-rental/request.md) | a document with lines and totals, an approval, a report, an e-mail |
| [leave-tracker](leave-tracker/request.md) | personal pages, a manager's approval, reminders, and a rule the intent does not express |
| [warehouse](warehouse/request.md) | tools for an AI assistant, and data that must not reach it |
| [purchase-requests](purchase-requests/request.md) | an approval of every line, by different people |
| [library](library/request.md) | a change to an application that exists, without touching the rest |

An example passes when the file is valid, generates and publishes as Claude wrote it, with no correction by hand. Rounds of Claude's own validation are allowed: the skill asks for them.

## Run them

Run them after a new release of the products, or a change of a skill. Start a clean product:

```bash
docker run --rm -d --name codbex-examples -p 127.0.0.1:8271:80 ghcr.io/codbex/codbex-atlas:15.66.0
```

Let Claude write each `app.intent`, and any file that belongs beside it, into `<folder>/<example>/`, in a session that has the plugin and no other project open. Then check them all:

```bash
node scripts/check-examples.mjs <folder> http://localhost:8271
```

The script publishes the applications to that product, so give it a product of its own. It proves that they are generated, compiled and answer. Whether each does what its request asks is read by a person, against the list in `request.md`.
