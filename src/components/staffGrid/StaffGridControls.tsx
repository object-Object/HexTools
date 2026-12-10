import { ActionIcon, Stack } from "@mantine/core";
import { useDisclosure, type UseStateHistoryValue } from "@mantine/hooks";
import {
  IconArrowBackUp,
  IconArrowForwardUp,
  IconFocusCentered,
  IconMenu2,
  IconTrash,
} from "@tabler/icons-react";

import { StaffGridSidebar, type StaffGridSidebarProps } from "@hextools/react";
import { type ResolvedPattern } from "@hextools/renderer/staffGrid";

import { staffGridButtonProps } from "./StaffGrid.lib";
import type { StaffGridPaletteProps } from "./StaffGridPalette";
import StaffGridPalette from "./StaffGridPalette";
import StaffGridSettings, {
  type StaffGridSettingsProps,
} from "./StaffGridSettings";

export interface StaffGridControlsProps
  extends
    StaffGridPaletteProps,
    StaffGridSettingsProps,
    Pick<StaffGridSidebarProps, "onPanToPattern"> {
  patterns: readonly ResolvedPattern[];
  onPatternsChange: (patterns: readonly ResolvedPattern[]) => unknown;
  onPatternsUndo: () => unknown;
  onPatternsRedo: () => unknown;
  onPatternsClear: () => unknown;
  patternsHistory: UseStateHistoryValue<readonly ResolvedPattern[]>;
  onResetPanAndZoom: () => unknown;
}

export default function StaffGridControls({
  patterns,
  onPatternsChange,
  onPatternsUndo,
  onPatternsRedo,
  onPatternsClear,
  patternsHistory,
  patternType,
  onPatternTypeChange,
  settings,
  onSettingsChange,
  onResetSettings,
  onPanToPattern,
  onResetPanAndZoom,
}: StaffGridControlsProps) {
  const [sidebarOpen, { toggle: toggleSidebar, close: closeSidebar }] =
    useDisclosure(false);

  const hasDynamicResolutionURL = settings.dynamicResolutionURL != null;

  return (
    <>
      <Stack gap="xs" pos="absolute" top={16} right={16}>
        <StaffGridSettings
          settings={settings}
          onSettingsChange={onSettingsChange}
          onResetSettings={onResetSettings}
        />

        <ActionIcon {...staffGridButtonProps} onClick={toggleSidebar}>
          <IconMenu2 />
        </ActionIcon>

        {!settings.evaluatePatterns && (
          <>
            <StaffGridPalette
              patternType={patternType}
              onPatternTypeChange={onPatternTypeChange}
              disabled={hasDynamicResolutionURL}
            />

            <ActionIcon
              {...staffGridButtonProps}
              onClick={onPatternsUndo}
              disabled={
                patternsHistory.current === 0 || hasDynamicResolutionURL
              }
            >
              <IconArrowBackUp />
            </ActionIcon>

            <ActionIcon
              {...staffGridButtonProps}
              onClick={onPatternsRedo}
              disabled={
                patternsHistory.current === patternsHistory.history.length - 1
                || hasDynamicResolutionURL
              }
            >
              <IconArrowForwardUp />
            </ActionIcon>
          </>
        )}

        <ActionIcon
          {...staffGridButtonProps}
          onClick={onPatternsClear}
          disabled={patterns.length === 0}
        >
          <IconTrash />
        </ActionIcon>

        <ActionIcon {...staffGridButtonProps} onClick={onResetPanAndZoom}>
          <IconFocusCentered />
        </ActionIcon>
      </Stack>

      <StaffGridSidebar
        patterns={patterns}
        onPatternsChange={onPatternsChange}
        onPanToPattern={onPanToPattern}
        opened={sidebarOpen}
        onClose={closeSidebar}
      />
    </>
  );
}
