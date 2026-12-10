import { useEffect, useState } from "react";
import { LuaEngine, LuaFactory } from "wasmoon";

import { HexDir } from "@hextools/renderer/staffGrid";

import HexLuaHexcasting from "../../HexLua/Hexcasting.lua?raw";
import HexLuaPluginsHexcastingActions from "../../HexLua/Plugins/hexcasting/Actions.lua?raw";
import HexLuaPluginsHexcastingIotas from "../../HexLua/Plugins/hexcasting/Iotas.lua?raw";
import HexLuaPluginsHexcastingOverloads from "../../HexLua/Plugins/hexcasting/Overloads.lua?raw";
import HexLuaPluginsHexcastingSpecialHandlers from "../../HexLua/Plugins/hexcasting/SpecialHandlers.lua?raw";
import HexLuaPluginsInternalIotas from "../../HexLua/Plugins/internal/Iotas.lua?raw";
import HexLuaHexSpecialHandlers from "../../HexLua/hexSpecialHandlers.lua?raw";
import HexLuaHexUtils from "../../HexLua/hexUtils.lua?raw";
import HexLuaHexactions from "../../HexLua/hexactions.lua?raw";
import HexLuaHexiotas from "../../HexLua/hexiotas.lua?raw";
import HexLuaHexoverloads from "../../HexLua/hexoverloads.lua?raw";
import InitHexVM from "../lua/initHexVM.lua?raw";

export interface HexVM {
  executePattern(direction: HexDir, signature: string): ExecutePatternResult;
  reset(): void;
}

// keep in sync with initHexVM.lua
export interface ExecutePatternResult {
  resolutionType:
    | "Evaluated"
    | "Escaped"
    | "Undone"
    | "Errored"
    | "Invalid"
    | "Unresolved";
  stack: string[];
}

interface RawExecutePatternResult extends Omit<ExecutePatternResult, "stack"> {
  // an empty lua array is mapped to {} instead of []
  stack: string[] | object;
}

export function useHexVM() {
  const [hexVM, setHexVM] = useState<HexVM | null>(null);

  useEffect(() => {
    let lua: LuaEngine | null = null;
    let isMounted = true;

    void (async () => {
      mountPromise ??= mountHexLua();
      await mountPromise;

      lua = await luaFactory.createEngine();
      await lua.doFile("initHexVM.lua");

      const executePattern = lua.global.get("executePattern") as (
        direction: string,
        signature: string,
      ) => RawExecutePatternResult;
      const reset = lua.global.get("reset") as () => void;

      if (isMounted) {
        setHexVM({
          executePattern(direction, signature) {
            const { stack, ...rest } = executePattern(
              HexDir[direction],
              signature,
            );
            return {
              ...rest,
              stack: Array.isArray(stack) ? (stack as string[]) : [],
            };
          },
          reset,
        });
      } else {
        lua.global.close();
      }
    })();

    return () => {
      isMounted = false;
      lua?.global.close();
    };
  }, []);

  return hexVM;
}

async function mountHexLua() {
  await Promise.all([
    ...[
      ["Hexcasting", HexLuaHexcasting],
      ["Plugins/hexcasting/Actions", HexLuaPluginsHexcastingActions],
      ["Plugins/hexcasting/Iotas", HexLuaPluginsHexcastingIotas],
      ["Plugins/hexcasting/Overloads", HexLuaPluginsHexcastingOverloads],
      [
        "Plugins/hexcasting/SpecialHandlers",
        HexLuaPluginsHexcastingSpecialHandlers,
      ],
      ["Plugins/internal/Iotas", HexLuaPluginsInternalIotas],
      ["hexSpecialHandlers", HexLuaHexSpecialHandlers],
      ["hexUtils", HexLuaHexUtils],
      ["hexactions", HexLuaHexactions],
      ["hexiotas", HexLuaHexiotas],
      ["hexoverloads", HexLuaHexoverloads],
    ].map(([path, content]) =>
      luaFactory.mountFile(`hexEmulator/${path}.lua`, content),
    ),
    luaFactory.mountFile("initHexVM.lua", InitHexVM),
  ]);
}

const luaFactory = new LuaFactory();

let mountPromise: Promise<void>;
