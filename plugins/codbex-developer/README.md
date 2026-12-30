# codbex Developer

Helps Claude build business applications on the codbex products, such as Atlas, and on Eclipse Dirigible, which they are built on. You describe the application, and Claude writes the intent the platform generates it from, with the keys that really exist in the language instead of guesses.

## Install

```
/plugin marketplace add codbex/claude-plugins
/plugin install codbex-developer@codbex-plugins
```

## What it does

| Skill | Ask, for example |
| --- | --- |
| `write-intent` | "Write an intent for a library: members, books, loans, and an approval for a loan longer than a month" |
| `offer-assistant-tools` | "Let an assistant answer questions about our tickets, without the internal notes" |
| `connect-assistant` | "Claude gets a 404 from my application's MCP address" |

The skills describe version 15.66 of the products. Claude picks the right one by itself.

## What you need

To check what Claude writes, a running product with the Web IDE. A local one is enough, and Claude can start it with Docker when you agree. You press Generate and Publish yourself.

Help: https://www.codbex.com/documentation/tooling/claude-plugin. Questions and mistakes: https://github.com/codbex/claude-plugins/issues.

The plugin holds instructions alone: it runs no server, starts nothing by itself and sends no data anywhere.

## License

[Eclipse Public License 2.0](LICENSE). The references of `write-intent` come from [Eclipse Dirigible](https://github.com/eclipse-dirigible/dirigible), under the same license.
