# File Explorer SDK

A JavaScript SDK for managing files and folders in memory. It supports nested
folders, search, undo and redo, change subscriptions, and atomic transactions.
The SDK runs independently of React and has no runtime dependencies.

[View the illustrated guide (PDF)](File-Explorer-SDK-Guide.pdf) for a walkthrough
of the React demo, SDK design decisions, and API examples.

## Run locally

Use Node.js 24 and npm. From the repository root, run the following commands.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. The [React demo](demo/) imports the
[SDK](sdk/) through npm workspaces. Both packages share the root install.

| Command           | Purpose                            |
| ----------------- | ---------------------------------- |
| `npm run build`   | Build the demo in `demo/dist`      |
| `npm run preview` | Serve the production build locally |
| `npm run example` | Run the standalone SDK example     |
| `npm test`        | Run the workspace test suites      |

The [example](examples/main.js) starts with this tree, then runs through edits,
searches, undo and redo, and a bulk delete. It also prints a few expected errors
to show what happens when an operation fails.

```text
My Files
├── Documents
│   ├── Resume.pdf
│   └── Project Plan.docx
├── Images
│   ├── Photo.png
│   └── Logo.svg
└── Notes.txt
```

## Getting started

Run the JavaScript examples in order from an ES module at the repository root.

```js
import { FileExplorerSDK } from "./sdk/index.js";
import { loadSampleData } from "./examples/sample-data.js";

const sdk = new FileExplorerSDK(loadSampleData);

console.log(sdk.canUndo()); // false
console.log(sdk.getTree().children.map((item) => item.name));
// ["Documents", "Images", "Notes.txt"]

const work = sdk.createFolder("root", "Work");
const draft = sdk.createFile(work.id, "Draft.txt");
sdk.rename(draft.id, "Report.txt");

console.log(sdk.getItem(draft.id).name); // Report.txt
```

Use `new FileExplorerSDK()` for an empty **My Files** folder. To supply your own
starting tree, pass a synchronous function to the constructor. It receives the
same editor as a [transaction](#atomic-transactions).

```js
const project = new FileExplorerSDK((tx) => {
  const src = tx.createFolder("root", "src");
  tx.createFile(src.id, "index.js");
});
```

Initialization runs once per instance. Invalid data makes the constructor
throw. A successful initialization sets the first snapshot with both history
stacks empty. Undo can take you back to that tree and stops there.

## Public API

### Read and edit items

All IDs and names are strings. The root ID is always `"root"`. Use the IDs
returned by the SDK for everything else.

| Method                         | Return value                                                                       |
| ------------------------------ | ---------------------------------------------------------------------------------- |
| `getItem(id)`                  | The current frozen item. A folder's `children` contains IDs.                       |
| `getTree(id = "root")`         | The requested subtree with nested child objects, or a single file.                 |
| `getSnapshot()`                | The frozen map of all items keyed by ID. Its reference stays stable between edits. |
| `createFile(parentId, name)`   | The new file.                                                                      |
| `createFolder(parentId, name)` | The new folder with an empty child list.                                           |
| `rename(id, name)`             | The renamed item with its original ID.                                             |
| `move(id, destinationId)`      | The moved item with its original ID and updated parent.                            |
| `copy(id, destinationId)`      | The new copy. Each descendant also receives a fresh ID.                            |
| `delete(id)`                   | The removed item. Deleting a folder removes its entire subtree.                    |

An item you already hold describes the moment you read it. After an edit,
use `getItem(id)` to read the latest version.

```js
const archive = sdk.createFolder("root", "Archive");
const backup = sdk.copy(draft.id, archive.id);
sdk.move(draft.id, "root");
sdk.delete(draft.id);

console.log(sdk.getItem(backup.id).name); // Report.txt
```

### Validation and errors

Names are trimmed and must contain at least one non-space character. Sibling
names are unique across files and folders, ignoring case. Copying into a folder
that already contains `Report.txt` produces `Report copy.txt`, then
`Report copy 2.txt`.

Only folders can contain items. A folder cannot be moved or copied into itself
or a descendant. The root cannot be renamed, moved, copied, or deleted.

Invalid edits throw before changing the snapshot or history. Looking up a
missing ID also throws. Catch errors at the point where you can show a message
or choose another action.

```js
try {
  sdk.createFile("root", "notes.TXT");
} catch (error) {
  console.log(error.message); // An item with this name already exists
}
```

### Search

`search(query = "", options = {})` matches part of a name anywhere in the
hierarchy. Matching ignores case and trims the query. An empty query includes
every item except the root, subject to filtering and pagination.

| Option     | Accepted values                      | Default  |
| ---------- | ------------------------------------ | -------- |
| `type`     | `"all"`, `"file"`, `"folder"`        | `"all"`  |
| `sortBy`   | `"name"`, `"type"`                   | `"name"` |
| `order`    | `"asc"`, `"desc"`                    | `"asc"`  |
| `page`     | Positive safe integer, starting at 1 | `1`      |
| `pageSize` | Positive safe integer                | `10`     |

```js
const results = sdk.search("resume", { type: "file", pageSize: 5 });
console.log(results.items[0].path); // My Files / Documents / Resume.pdf
```

The result contains `items`, `total`, `totalPages`, `page`, and `pageSize`.
Each result includes the item fields and its full display path. Sorting by
type uses the name as a tie-breaker. Names sort numerically, so File 2 comes
before File 10 in ascending order. A page beyond the last returns an empty
`items` array. Invalid options and non-string queries throw.

In the demo, both grid and list views show each match's name, type and
parent location. For example, **Resume.pdf** shows **File · My Files / Documents**.
This lets you distinguish matches with the same name in different folders.

### Undo and redo

| Method      | Return value                                                     |
| ----------- | ---------------------------------------------------------------- |
| `canUndo()` | `true` if an earlier snapshot is available.                      |
| `canRedo()` | `true` if an undone change can be reapplied.                     |
| `undo()`    | `true` after restoring the previous snapshot, otherwise `false`. |
| `redo()`    | `true` after reapplying an undone snapshot, otherwise `false`.   |

A successful edit pushes the previous snapshot onto the undo stack and clears
redo. Undo moves the current snapshot to the redo stack and restores the last
undo entry. Redo reverses that process. Restoring a deleted folder brings back
its descendants, IDs, and child order together.

Failed edits, reads, renaming to the same name, and moving to the current
parent leave both stacks unchanged.

### Change subscriptions

`subscribe(listener)` registers a function and returns an unsubscribe function.
Listeners run synchronously after the snapshot and history have been updated.

```js
const unsubscribe = sdk.subscribe(({ type, item }) => {
  console.log(type, item?.name);
});

sdk.rename(backup.id, "Backup.txt"); // rename Backup.txt
unsubscribe();
sdk.undo(); // Restores Report.txt without calling this listener
```

Events contain `{ type, item }`. For `createFile`, `createFolder`, `rename`,
`move`, `copy`, and `delete`, the item is the operation's return value. For
`undo`, `redo`, and `transaction`, the item is `null`. Read `getSnapshot()` for
the complete state.

Registering the same function twice produces one notification per change.
Calling unsubscribe more than once is safe. A listener that throws is logged
and the remaining listeners still run. Reads and rejected edits stay silent.

### Atomic transactions

`transaction(callback)` groups edits into one undoable change and returns the
callback's result. Use the supplied editor for all writes in the callback.
It exposes the six edit methods listed above with the same arguments and
return values.

```js
const removedIds = sdk.transaction((tx) => {
  const first = tx.delete(work.id);
  const second = tx.delete(archive.id);
  return [first.id, second.id];
});

sdk.undo(); // Restores both folders and their contents
```

Each edit sees earlier changes in the draft. Reads through the SDK see the
last committed snapshot until the callback finishes. A changed draft creates
one history entry and one transaction event. An empty transaction does neither.

If an edit fails or the callback throws, the SDK discards the draft and
rethrows the error. Catching an edit error inside the callback still cancels
the batch. History and subscriptions receive no changes from a failed batch.

Transactions are synchronous. Nested transactions, direct SDK writes, undo,
and redo are blocked during the callback. The editor expires when the callback
finishes. Rollback covers only SDK data.

## How the SDK stores data

[The SDK](sdk/index.js) owns the current snapshot, two history stacks, and a
map of listeners to cleanup functions. Each item has an `id`, `name`, `type`, and `parentId`. The
root's parent is `null`. Folders also store an ordered array of child IDs.

- [Tree operations](sdk/tree.js) look up items by ID and build nested objects
  recursively for `getTree()`. Edits copy the top-level map and replace the
  affected records. Unchanged records are shared across snapshots.
- [Search](sdk/search.js) scans the current map, sorts matching items, and
  follows parent IDs to build paths for the requested page.
- [Transactions](sdk/transaction.js) reuse the same edit functions and
  validation rules on a private draft. [Sample data](examples/sample-data.js)
  lives outside the SDK so each consumer can choose its starting tree.

The map, item records, and child ID arrays are frozen. Tree views and search
results can be read without giving callers write access to internal state.

## Working with a selection

Click **Select** and choose files or folders in the grid or list. Selection
persists across filters, pages and folder navigation. **Select all visible**
only changes the current view. The toolbar shows how many selected items are
outside that view. Press Escape to leave selection mode.

- **Copy** or **Cut** remembers the selected items. Open the destination
  folder and press **Paste**. The keyboard shortcuts are Cmd/Ctrl + C, X and V.
  Copies can be pasted repeatedly. Cut clears after a successful paste.
  Removing a source invalidates the whole clipboard.
- **Move to…** opens a destination picker. A selected folder and its
  descendants are excluded. Items already at the destination stay in place.
- **Delete selected** opens a confirmation with the names and paths of the
  affected branches. Deleting a folder includes all its contents.

When a folder and its descendants are selected together, the demo operates on
the folder once. Each bulk edit uses one SDK transaction. Undo restores the
whole batch. A failed operation keeps the selection or clipboard available
for another attempt. The internal clipboard holds IDs for this session only.

## React rendering

The demo reads the SDK snapshot through `useSyncExternalStore`. Selection,
expansion, clipboard state and search controls live in React. A separate
subscription keeps the ten most recent changes available while Details is
closed. Both subscriptions clean up on unmount.

### Sidebar observations

The following counts came from the same sequence in headless Chrome with
the sample tree expanded. Both production builds had temporary logging enabled
for the comparison. Each call to the component that renders one sidebar row
counts once. The numbers exclude list traversal, unmounts and DOM updates.

| Action                                                          | Before | After |
| --------------------------------------------------------------- | -----: | ----: |
| Open the demo                                                   |      8 |     8 |
| Type `r` in search                                              |      8 |     0 |
| Clear search                                                    |      8 |     0 |
| Select Resume.pdf                                               |      8 |     2 |
| Collapse Documents                                              |      6 |     1 |
| Expand Documents                                                |      8 |     3 |
| Create Draft.txt in My Files                                    |      9 |     3 |
| Select Resume.pdf again, then measure only its rename to CV.pdf |      9 |     1 |
| Open Documents, then measure only its deletion                  |      6 |     1 |
| Undo the folder deletion                                        |      9 |     4 |
| Switch to list view                                             |      9 |     0 |

During development, [FileTree](demo/src/components/FileTree.jsx) logs
`[tree]` and the item name. Strict Mode can produce extra calls in development.
The regular production build omits these logs.

### Why the counts changed

- The sidebar receives stable open and toggle callbacks. Typing in search or
  changing the grid layout leaves the sidebar props unchanged.
- Expanded lists read the latest tree context. Each memoized row receives its
  own immutable item and individual flags. Renaming a nested file updates its
  row even when its parent folder keeps the same reference. Expanded lists
  still visit visible children when the context changes.
- [Explorer](demo/src/Explorer.jsx) caches search results and folder groups
  across unrelated UI changes. A new SDK snapshot invalidates the cache so
  edits appear in the current search. The clipboard shortcut listener stays
  attached while reading the latest selection and destination.

## Tests

The [SDK tests](sdk/tests/) cover initialization, edits, validation, mutation
protection, search, history, subscriptions, and transaction rollback. The
[React tests](demo/tests/) use Vitest, React Testing Library and jsdom to
check subscription cleanup, UI updates, validation errors, clipboard behavior,
pagination, multi-selection and rollback. The tests simulate opening and
closing native dialogs in jsdom.
Run both suites from the repository root or target one workspace.

```sh
npm test
npm test -w demo
npm test -w sdk -- tests/initialization.test.js
```

## Completed bonus features

1. **[Atomic transactions](#atomic-transactions)** group several edits into
   one undo step and one change notification. If any edit fails, the SDK
   discards the entire batch.
2. **[Multi-selection and bulk deletion](#working-with-a-selection)** let you
   select items across pages and delete them in one transaction. Selecting
   a folder and a child deletes the branch once. A successful delete clears
   the selection. A failed delete keeps it available for retry.

The demo also supports recursive folder copies and bulk copy, cut, paste
and move.

## Known limitations

- Files contain metadata only. Closing the process or creating a new instance
  starts a new session. There is no disk or database storage.
- History has no size limit. Large trees and long editing sessions can use
  significant memory. Very deep trees may reach the JavaScript recursion limit.

## License

[MIT](LICENSE)
