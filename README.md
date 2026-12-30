# claude-plugins

Claude plugins published by [codbex](https://www.codbex.com).

| Plugin | For |
| --- | --- |
| [codbex-developer](plugins/codbex-developer) | developers who build applications on the codbex products |

## Install

In Claude Code:

```
/plugin marketplace add codbex/claude-plugins
/plugin install codbex-developer@codbex-plugins
```

## Update the plugin for a new release

The references of the `write-intent` skill are generated from the guide the Intent Editor's own assistant uses, so there is no second copy to keep by hand. For a new release of the products:

```bash
node scripts/sync-intent-guide.mjs 15.66.0
```

The script stops when the release added a construct it has no file for: name one in its map. It also stops when the plugin holds more text than the Claude directory takes: name a part few applications need in `PUBLISHED`, and the reference links to the specification instead. Then raise `version` in the plugin's `plugin.json`, because installed plugins are updated only when it changes.

Then run the [examples](examples), the set the plugin is judged by.

Before a pull request:

```bash
node scripts/sync-intent-guide.mjs --check
```

```bash
claude plugin validate --profile directory plugins/codbex-developer
```

This repository is public. Nothing about a customer or an internal project goes into it.

## License

[Eclipse Public License 2.0](LICENSE)
