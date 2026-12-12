import { useHotkeys, useStateHistory } from "@mantine/hooks";
import _ from "lodash";
import { useRef, useState } from "react";

import { StaffGrid, type StaffGridRef, useDeviceMotion } from "@hextools/react";
import { useIsTouchscreen } from "@hextools/react";
import { useLocalStorageObject } from "@hextools/react";
import {
  DEFAULT_PATTERN_TYPE,
  GuiSpellcasting,
  HexCoord,
  PATTERN_TYPES,
  type ResolvedPattern,
} from "@hextools/renderer/staffGrid";

import { useHexVM } from "../../hooks/useHexVM";
import type { HexToolsGridSettings } from "./StaffGrid.lib";
import StaffGridControls from "./StaffGridControls";
import StaffGridStack from "./StaffGridStack";
import StaffGridTimer from "./StaffGridTimer";

export default function StaffGridPage() {
  const isTouchscreen = useIsTouchscreen();

  const [patterns, patternsHandlers, patternsHistory] = useStateHistory<
    readonly ResolvedPattern[]
  >([]);

  const [stack, setStack] = useState<readonly string[]>([]);

  // HACK
  const latestPatternsRef = useRef(patterns);
  // eslint-disable-next-line react-hooks/refs
  latestPatternsRef.current = patterns;

  const resolvePattern = (pattern: ResolvedPattern) => {
    patternsHandlers.set(
      latestPatternsRef.current.map((other) =>
        HexCoord.equals(pattern.origin, other.origin)
        && pattern.pattern.signature === other.pattern.signature
          ? { ...other, type: pattern.type }
          : other,
      ),
    );
  };

  const [drawTimeMs, setDrawTimeMs] = useState<number | null>(null);
  const [prevDrawTimeMs, setPrevDrawTimeMs] = useState<number | null>(null);

  const staffGridRef = useRef<StaffGridRef>(null);

  const defaultSettings: HexToolsGridSettings = {
    ...GuiSpellcasting.getDefaultSettings({
      isTouchscreen,
    }),
    showDrawTime: false,
    evaluatePatterns: false,
    dynamicResolutionURL: null,
  };

  const [settings, setSettings] = useLocalStorageObject<HexToolsGridSettings>({
    key: "staff-grid-settings",
    defaultValue: defaultSettings,
  });

  const isDynamicPatternResolving =
    settings.evaluatePatterns || settings.dynamicResolutionURL != null;
  const defaultPatternType = isDynamicPatternResolving
    ? PATTERN_TYPES.Unresolved
    : DEFAULT_PATTERN_TYPE;
  const [patternType, setPatternType] = useState(DEFAULT_PATTERN_TYPE);

  const [prevIsDynamicPatternResolving, setPrevIsDynamicPatternResolving] =
    useState(isDynamicPatternResolving);
  if (isDynamicPatternResolving !== prevIsDynamicPatternResolving) {
    setPrevIsDynamicPatternResolving(isDynamicPatternResolving);
    setPatternType(defaultPatternType);
  }

  const hexVM = useHexVM();

  const onPatternsUndo = () => {
    if (!settings.evaluatePatterns) {
      patternsHandlers.back();
    }
  };

  const onPatternsRedo = () => {
    if (!settings.evaluatePatterns) {
      patternsHandlers.forward();
    }
  };

  const onPatternsClear = () => {
    patternsHandlers.set([]);
    hexVM?.reset();
    setStack([]);
  };

  useHotkeys([
    ["Escape", () => staffGridRef.current?.cancelPattern()],
    ["mod+Z", () => onPatternsUndo()],
    ["mod+Y", () => onPatternsRedo()],
    ["mod+shift+Z", () => onPatternsRedo()],
  ]);

  useDeviceMotion({
    shakeDuration: 1500,
    shakeThreshold: 15,
    onMeanAcceleration: (meanAcceleration) => {
      staffGridRef.current?.setZappyMultiplier(
        settings.zappyOnShake ? _.clamp(meanAcceleration / 5, 1, 3) : 1,
      );
    },
    onShake: () => {
      switch (settings.shakeAction) {
        case "none":
          break;
        case "undo":
          onPatternsUndo();
          break;
        case "clear":
          onPatternsClear();
          break;
      }
    },
  });

  const onPanToPattern = (pattern: ResolvedPattern) => {
    staffGridRef.current?.panToPattern(pattern);
  };

  const onResetPanAndZoom = () => {
    staffGridRef.current?.resetPanAndZoom();
  };

  const onPatternDrawn = async (
    pattern: ResolvedPattern,
    newDrawTimeMs: number,
  ) => {
    setDrawTimeMs(newDrawTimeMs);
    setPrevDrawTimeMs(drawTimeMs);

    if (hexVM != null && settings.evaluatePatterns) {
      const { resolutionType, stack } = hexVM.executePattern(
        pattern.pattern.startDir,
        pattern.pattern.signature,
      );
      setTimeout(() => {
        // HACK: if we don't do this in a timeout, it runs before the patterns have updated in state, so the pattern disappears
        // TODO: we could return the type instead?
        resolvePattern({ ...pattern, type: PATTERN_TYPES[resolutionType] });
        // do this in the same timeout for consistency
        setStack(stack);
      }, 1);
    } else if (settings.dynamicResolutionURL != null) {
      const url = new URL("/resolve", settings.dynamicResolutionURL);
      url.searchParams.append("signature", pattern.pattern.signature);
      const response = await fetch(url, {
        method: "POST",
      });

      const rawType = (await response.json()) as string;
      const type =
        rawType in resolveResponseToType
          ? resolveResponseToType[rawType as keyof typeof resolveResponseToType]
          : PATTERN_TYPES.Unresolved;

      resolvePattern({ ...pattern, type });
    }
  };

  return (
    <>
      <StaffGrid
        patterns={patterns}
        onPatternsChange={patternsHandlers.set}
        patternType={patternType}
        onPatternTypeChange={setPatternType}
        onPatternDrawn={onPatternDrawn}
        settings={settings}
        ref={staffGridRef}
      />

      {settings.showDrawTime && (
        <StaffGridTimer
          drawTimeMs={drawTimeMs}
          prevDrawTimeMs={prevDrawTimeMs}
        />
      )}

      <StaffGridControls
        patterns={patterns}
        onPatternsChange={patternsHandlers.set}
        onPatternsUndo={onPatternsUndo}
        onPatternsRedo={onPatternsRedo}
        onPatternsClear={onPatternsClear}
        patternsHistory={patternsHistory}
        patternType={patternType}
        onPatternTypeChange={setPatternType}
        settings={settings}
        onSettingsChange={setSettings}
        onResetSettings={() => setSettings(defaultSettings)}
        onPanToPattern={onPanToPattern}
        onResetPanAndZoom={onResetPanAndZoom}
      />

      {settings.evaluatePatterns && stack.length > 0 && (
        <StaffGridStack stack={stack} />
      )}
    </>
  );
}

const resolveResponseToType = {
  unresolved: PATTERN_TYPES.Unresolved,
  evaluated: PATTERN_TYPES.Evaluated,
  escaped: PATTERN_TYPES.Escaped,
  undone: PATTERN_TYPES.Undone,
  errored: PATTERN_TYPES.Errored,
  invalid: PATTERN_TYPES.Invalid,
};
