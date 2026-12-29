---
name: connect-assistant
description: Connects Claude or another AI assistant to a running application on a codbex product or Eclipse Dirigible over the Model Context Protocol (MCP) - turning access on, the address, the sign-in, and what to do when it answers 404, 401 or 403 or shows no tools. Use when the user wants to connect an assistant to their deployed or local application, or when such a connection fails.
---

# Connect an assistant to a running application

Three things are needed: the application offers tools (skill `offer-assistant-tools`), the tenant lets assistants in, and the assistant is given the address. This describes version 15.63 and later.

## 1. Turn access on

An owner of the tenant, an `ADMINISTRATOR` or an `OPERATOR` opens **Settings > Assistants** in the application shell (`/services/web/application/`), switches the access on and may limit it to some roles. It is a decision of the user about their data: say what it opens, and let them do it.

Before that, agree on what may leave. The assistant receives the names and descriptions of the tools and the answer of every call. That data is then under the terms of the assistant's vendor.

## 2. Let people sign in

Set on the deployment, and restart it:

```bash
DIRIGIBLE_MCP_OAUTH_ENABLED=true
```

The assistant then needs the address alone. It opens the deployment's own sign-in in the browser, and the person allows the connection on a consent page. The password never reaches the assistant. Behind a proxy that ends TLS, set `SERVER_FORWARD_HEADERS_STRATEGY=framework` as well, or the addresses the deployment announces are wrong.

Without this setting the address accepts only what the deployment's login accepts: a bearer token, or a user name and a password on the `basic` profile. An assistant holding those can do everything the person can, so use it for tests alone.

## 3. Give the assistant the address

| Address | Offers |
| --- | --- |
| `https://<host>/services/mcp/<project>` | the tools of one application. Prefer it |
| `https://<host>/services/mcp` | the tools of every published application |

In Claude Code:

```bash
claude mcp add --transport http <name> https://<host>/services/mcp/<project>
```

Then `/mcp`, the server, **Authenticate**. In claude.ai and the Claude app, add a custom connector with the same address. That connector is called from Anthropic's servers, so it cannot reach `localhost` or a private network.

## When it does not work

| What happens | Why |
| --- | --- |
| 404 | access is off for the tenant, the project offers no tool, or its name is misspelled |
| 401 and no sign-in opens | `DIRIGIBLE_MCP_OAUTH_ENABLED` is not `true` |
| "Refused to open sign-in URL ... must be https" | the Claude app opens a sign-in over `https` alone, on `localhost` too. Serve the application over `https` with a certificate the computer trusts |
| 403 | the person holds none of the roles the access is limited to |
| Connected, and no tools or fewer | a tool is offered only to a person who may call it. Check the person's roles. Platform roles such as `ADMINISTRATOR` do not count through the sign-in |
| The sign-in worked and later stopped | access was turned off, somebody ended the connection, or the person has not used the application for a day under Keycloak or Cognito. Sign in again |
| "Too many calls" or "result too large" | the limits of the deployment. Ask for less, or for a narrower tool |
| A change did not happen | it waits on the **Proposals** page of the application for its person |

**Settings > Assistants** shows every connection and a record of the calls, without their content. Start there.

Full documentation: https://www.dirigible.io/help/operate/assistants
