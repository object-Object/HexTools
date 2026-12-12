---@diagnostic disable: lowercase-global

-- keep in sync with useHexVM.ts
---@class ExecutePatternResult
---@field resolutionType "Evaluated"|"Escaped"|"Undone"|"Errored"|"Invalid"|"Unresolved"
---@field stack string[]

platform = {
    platform = "HexTools",
    -- TODO: output this somehow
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
    -- TODO: implement?
    readChat = nil,
    Plugins = {
        "hexcasting",
        "internal",
    },
}

---@type unknown
local Hexcasting = platform.require("hexEmulator/Hexcasting")

local function buildCast()
    return Hexcasting.Iotas.internal.cast:new(
        Hexcasting.Iotas.hexcasting.null:new(), -- caster
        Hexcasting.Iotas.internal.stack:new(), -- continuation
        Hexcasting.Iotas.internal.world:new(), -- world
        Hexcasting.Iotas.internal.stack:new() -- stack
    )
end

local cast = buildCast()

---@param direction string
---@param signature string
---@return ExecutePatternResult
function executePattern(direction, signature)
    -- setup
    local hex = Hexcasting.Iotas.hexcasting.pattern:new(direction, signature)
    cast.continuations:push(Hexcasting.Iotas.hexcasting.FrameEvaluate:new(hex))

    -- execute
    local prevStack = cast.stack:copy()
    local prevDepth = cast.data.hexcasting and cast.data.hexcasting.introDepth.number or 0
    local prevConsidering = cast.data.hexcasting and cast.data.hexcasting.considering.bool or false
    local ok, err = pcall(cast.eval, cast)

    local resolutionType
    if ok then
        if
            not cast.data.hexcasting.considering.bool
            and (
                cast.data.hexcasting.introDepth.number > 0 and prevDepth > 0
                or prevConsidering
            )
        then
            resolutionType = "Escaped"
        else
            resolutionType = "Evaluated"
        end
    else
        if err:find("Unknown Pattern", 1, true) then
            resolutionType = "Invalid"
        else
            resolutionType = "Errored"
        end
        -- TODO: do something better with this
        print(err)
        -- if a pattern throws, it often leaves the stack in an inconsistent state, so roll it back
        cast.stack = prevStack
    end

    -- display
    local outputStack = {}
    for _, iota in pairs(cast.stack.list) do
        table.insert(outputStack, iota:display())
    end

    ---@type ExecutePatternResult
    return {
        resolutionType = resolutionType,
        stack = outputStack,
    }
end

function reset()
    cast = buildCast()
end
