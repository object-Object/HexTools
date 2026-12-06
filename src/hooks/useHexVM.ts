import { useEffect, useState } from "react";
import { LuaEngine, LuaFactory } from "wasmoon";

import luaHexcasting from "../../HexLua/Hexcasting.lua?raw";
import luaPluginsHexcastingActions from "../../HexLua/Plugins/hexcasting/Actions.lua?raw";
import luaPluginsHexcastingIotas from "../../HexLua/Plugins/hexcasting/Iotas.lua?raw";
import luaPluginsHexcastingOverloads from "../../HexLua/Plugins/hexcasting/Overloads.lua?raw";
import luaPluginsHexcastingSpecialHandlers from "../../HexLua/Plugins/hexcasting/SpecialHandlers.lua?raw";
import luaPluginsInternalIotas from "../../HexLua/Plugins/internal/Iotas.lua?raw";
import luaHexSpecialHandlers from "../../HexLua/hexSpecialHandlers.lua?raw";
import luaHexUtils from "../../HexLua/hexUtils.lua?raw";
import luaHexactions from "../../HexLua/hexactions.lua?raw";
import luaHexiotas from "../../HexLua/hexiotas.lua?raw";
import luaHexoverloads from "../../HexLua/hexoverloads.lua?raw";

export function useHexVM() {
  const [hexVM, setHexVM] = useState<LuaEngine | null>(null);

  useEffect(() => {
    let hexLua: LuaEngine | null = null;
    let isMounted = true;

    void (async () => {
      mountPromise ??= mountHexLua();
      await mountPromise;
      hexLua = await luaFactory.createEngine();
      await hexLua.doString(`
        platform = {
          platform = "HexTools",
          print = function(text, player) print(text) end,
          random = math.random,
          require = function(path)
            local ok, mod = pcall(require, path)
            if ok then
              return mod
            else
              return nil
            end
          end,
          file = nil,
          readChat = nil,
          Plugins = {
            "hexcasting",
            "internal",
          },
        }
      `);
      if (isMounted) {
        setHexVM(hexLua);
      } else {
        hexLua.global.close();
      }
    })();

    return () => {
      isMounted = false;
      hexLua?.global.close();
    };
  }, []);

  return hexVM;
}

async function mountHexLua() {
  await Promise.all(
    [
      ["Hexcasting", luaHexcasting],
      ["Plugins/hexcasting/Actions", luaPluginsHexcastingActions],
      ["Plugins/hexcasting/Iotas", luaPluginsHexcastingIotas],
      ["Plugins/hexcasting/Overloads", luaPluginsHexcastingOverloads],
      [
        "Plugins/hexcasting/SpecialHandlers",
        luaPluginsHexcastingSpecialHandlers,
      ],
      ["Plugins/internal/Iotas", luaPluginsInternalIotas],
      ["hexSpecialHandlers", luaHexSpecialHandlers],
      ["hexUtils", luaHexUtils],
      ["hexactions", luaHexactions],
      ["hexiotas", luaHexiotas],
      ["hexoverloads", luaHexoverloads],
    ].map(([path, content]) =>
      luaFactory.mountFile(`hexEmulator/${path}.lua`, content),
    ),
  );
}

const luaFactory = new LuaFactory();

let mountPromise: Promise<void>;
