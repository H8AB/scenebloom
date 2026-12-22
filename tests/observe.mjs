// Loaded only by the isolated CLI tests. Observe application I/O, including
// module loading. Does not capture OS calls or host agent actions.
import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { syncBuiltinESMExports } from "node:module";
const root = path.resolve(path.dirname(process.argv[1]), "..");
function mark(op, name) {
  const file = path.resolve(name instanceof URL ? fileURLToPath(name) : String(name));
  const rel = path.relative(process.cwd(),file);
  const inside = path.relative(root,file);
  const target = !rel.startsWith("..") ? rel : !inside.startsWith("..") ? "package/"+inside : "[outside]";
  process.stderr.write(JSON.stringify({op,target})+"\n");
}
for (const obj of [fs,fsp]) {
  for (const key of ["open","readFile","opendir","readdir","glob","mkdir","writeFile","stat","lstat","access","realpath"]) {
    for (const method of [key,key+"Sync"]) {
      const original = obj[method];
      if (!original) continue;
      obj[method] = function(name,...args) {
        mark(method,name);
        const value = original.call(this,name,...args);
        if (obj!==fsp || method!=="open") return value;
        return value.then(handle => {
          const read = handle.readFile.bind(handle);
          handle.readFile = (...args) => { mark("handle.readFile",name); return read(...args); };
          return handle;
        });
      };
    }
  }
}
syncBuiltinESMExports();
