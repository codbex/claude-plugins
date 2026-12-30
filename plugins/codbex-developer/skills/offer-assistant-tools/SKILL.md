---
name: offer-assistant-tools
description: Makes an application built on a codbex product or Eclipse Dirigible usable by AI assistants over the Model Context Protocol (MCP) - chooses and declares its tools in the intent or with @Tool in Java, keeps private data out, and lets an assistant propose changes that a person confirms. Use when the user wants Claude or another assistant to answer questions about an application's data, wants an MCP server for their application, or asks which tools to offer.
---

# Offer tools to assistants

An application offers an assistant nothing until its developer declares tools. Each tool is one named operation, called with the rights of the person the assistant works for. There is no server to write: the platform answers MCP for every published application that declares a tool.

This describes version 15.63 and later. Assistants cannot reach an application of a version before 15.51.

## Choose the tools

1. **Start from questions, not from tables.** Ask the user for the five questions people would put to the assistant, and who would ask them.
2. **Give each question the narrowest kind that answers it.** An assistant chooses better among eight clear tools than among thirty.

| The question | Kind |
| --- | --- |
| "Show me this ticket" | `read` |
| "Which tickets of this customer ..." | `search`, with `by` for exact values and `text` for a word |
| "How many, how much, on average, per month or customer" | `aggregate` |
| "What do we have on hand", "the movements of last month": a sum with a sign, or a list between two dates | `report`. The report's `parameters:` are the arguments of the tool, and its `period:` adds `fromDate` and `toDate` |
| "The ones waiting the longest", any rule of its own | `endpoint`, a Java class under `custom/` |
| "Open a ticket", "change its priority" | `create`, `update` |
| "Close it", a status move the model already has | `action`, over a transition |

3. **A search needs its keys.** To find the tickets of a customer by name, the assistant first needs a tool that finds the customer.
4. **Keep out what must not leave.** Everything a tool answers goes to the assistant's vendor. Declare `tools: false` on personal and internal fields, list `fields:` narrowly, and ask the user about each field that names a person, a salary, an account or a note.

## Declare them

In an intent application, in `app.intent`:

```yaml
tools:
  - name: find_customers
    title: Find customers
    description: Finds customers by their city or a part of their name, to learn the id a ticket search needs.
    search: Customer
    by: [city]
    text: [name]
  - name: find_tickets
    title: Find tickets
    description: Finds tickets by their status or their customer, or by a word of their subject.
    search: Ticket
    by: [status, customer]
    text: [subject]
    fields: [subject, priority, status, customer, openedOn]
  - name: change_ticket
    title: Change a ticket
    description: Proposes another subject or priority for a ticket.
    update: Ticket
    fields: [subject, priority]
```

Every key and every refusal is in [tools.md](../write-intent/references/tools.md) of the `write-intent` skill. Read it before writing, and check the file as that skill describes.

- `name` is what the call is made by: lower snake case. `title` is what the person reads, in their language.
- `description` is what the model chooses by. Say what the tool answers and when to use it, to a reader who knows nothing about the application. Say also what the arguments do not: what each id of a fixed list means ("1 for goods in, 2 for goods out"), which tool finds the id of a record, and which period is answered without dates.

In hand-written Java, `@Tool` on a method of a `@Controller` does the same: a `@Get` reads, a `@Post` or a `@Put` proposes, a `@Delete` is never a tool.

```java
@Get
@Roles("SupportAgent")
@Tool(name = "oldest_open_tickets", title = "Oldest open tickets",
        value = "The tickets that are still open, the longest waiting first.")
public Result run(@QueryParam("limit") @Documentation("How many tickets to answer, 20 at most") Integer limit) {
```

- Put `@Roles` on it. Without roles, every signed-in person of the tenant is offered the tool.
- Answer a record or a list of records, never a `Map`, so the assistant is given the shape of the answer. Limit the number of rows.
- A method that proposes takes its arguments from the path and the `@Body` alone, and refuses before it writes anything.

## Changes are proposals

A tool that writes changes nothing when it is called. The values wait on the **Proposals** page of the application until the person confirms them there, and an assistant cannot confirm. The reason is that a record or an e-mail the assistant reads may carry somebody else's instructions. Do not work around it with a `@Get` that writes.

## Try them

Generate, publish, and turn assistant access on under **Settings > Assistants** (it is off until then, and the address answers 404). Then list what a person with the application's role is offered:

```bash
curl -s -u admin:admin -H 'Content-Type: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}' \
  http://localhost:8080/services/mcp/<project>
```

The administrator passes every role check, so then let the user repeat it with `-u <user name>` of a person who holds the application's role and nothing more: `curl` asks them for the password. A tool that is missing from the list was refused at the publish (the **Problems** view says why) or is not for that person's role. To connect a real assistant, use the skill `connect-assistant`.

Full documentation: https://www.dirigible.io/help/develop/assistant-tools
