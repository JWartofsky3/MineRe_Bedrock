# Shared Bedrock structure helpers

Check this folder before adding a generator-specific validation loop. Keep layout rules such as routes to a particular trap in the generator.

## Chest clearance

Call the validator after adding decorations and jigsaw connectors, before writing each piece.

```js
import { validateChests } from "../structure-helpers/chests.mjs";

validateChests(name, part);
```

Regular and trapped chests need an open lid and a clear block in front of the latch. Jigsaw blocks are evaluated using their final state. Unset cells are accepted. The check works within one piece and cannot establish player reachability or choose the best aisle.

Use `{ checkFront: false }` as the third argument for lid-only validation, as in the legacy Wither Pyramid rooms.

Run `node --test tools/structure-helpers/chests.test.mjs` from the repository root.
